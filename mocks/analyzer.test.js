import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { listenAnalyzer } from './analyzer.mjs';

const ANCHOR = 1_700_000_000_000;
const ALL_GROUPS = [
  'cpu', 'heap', 'gc', 'metaspace', 'codecache', 'nmt', 'container', 'threads',
  'locks', 'vt', 'safepoint', 'jit', 'classes', 'socket', 'file', 'exceptions', 'alloc', 'endpoint',
];

describe('mock analyzer v2 contract', () => {
  let svc;
  let clock = ANCHOR;

  beforeAll(async () => {
    svc = await listenAnalyzer({
      port: 0,
      anchor: ANCHOR,
      staleAfterS: 25,
      staleGroup: 'thread',
      boot: ANCHOR,
      now: () => clock,
    });
  });

  afterAll(async () => {
    await svc.close();
  });

  async function get(path) {
    const res = await fetch(`${svc.baseUrl}${path}`);
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  }

  it('report has window from/to, jdk, and all 18 groups without UI invent fields', async () => {
    const { status, body } = await get('/v2/jvms/ns/pod/c/report');
    expect(status).toBe(200);
    expect(body.window).toEqual({
      from: expect.any(String),
      to: expect.any(String),
    });
    expect(body.jdk).toBe(21);
    expect(body.groups.map((g) => g.group).sort()).toEqual([...ALL_GROUPS].sort());
    for (const g of body.groups) {
      expect(g).toHaveProperty('group');
      expect(g).toHaveProperty('state');
      expect(g).toHaveProperty('metric');
      expect(g).toHaveProperty('unit');
      expect(g).toHaveProperty('open_incidents');
      expect(g).not.toHaveProperty('id');
      expect(g).not.toHaveProperty('name');
      expect(g).not.toHaveProperty('kpi');
      expect(g).not.toHaveProperty('incident_count');
    }
  });

  it('incidents match the four typed fixtures with stable ids', async () => {
    const a = await get('/v2/jvms/ns/pod/c/incidents');
    clock = ANCHOR + 6_000;
    const b = await get('/v2/jvms/ns/pod/c/incidents');
    expect(a.body.incidents).toHaveLength(4);
    expect(a.body.incidents.map((i) => i.id)).toEqual(b.body.incidents.map((i) => i.id));
    const types = a.body.incidents.map((i) => i.type).sort();
    expect(types).toEqual(['cpu_throttling', 'heap_near_full', 'long_pause', 'pool_saturation'].sort());
    for (const i of a.body.incidents) {
      expect(i).toMatchObject({
        id: expect.any(String),
        type: expect.any(String),
        group: expect.any(String),
        level: expect.any(String),
        status: expect.stringMatching(/open|closed/),
        t0: expect.any(String),
        headline: expect.any(String),
        how_bad: expect.any(Object),
      });
      expect(i.id).toContain(String(ANCHOR));
    }
    expect(a.body.incidents.filter((i) => i.status === 'open')).toHaveLength(2);
  });

  it('charts return series points for the 15m window', async () => {
    const { status, body } = await get('/v2/jvms/ns/pod/c/charts/alloc_rate?start=1');
    expect(status).toBe(200);
    expect(body.series[0].metric).toMatch(/alloc/);
    expect(body.series[0].points.length).toBeGreaterThan(10);
    expect(body.series[0].points[0]).toHaveLength(2);
    expect(body.trend).toBeTruthy();
    const threads = await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1');
    expect(threads.body.trend).toBeNull();
  });

  it('query returns points or rows', async () => {
    const pts = await get('/v2/jvms/ns/pod/c/query?group=cpu&metric=cpu.throttled.pct&start=1');
    expect(pts.status).toBe(200);
    expect(pts.body.points?.length || pts.body.rows?.length).toBeGreaterThan(0);
    expect(pts.body.unit).toBeTruthy();
  });

  it('get_jvm_info has gc.old and gc.young', async () => {
    const { status, body } = await get('/v2/jvms/ns/pod/c/tools/get_jvm_info');
    expect(status).toBe(200);
    expect(body.gc.old).toBeTruthy();
    expect(body.gc.young).toBeTruthy();
  });

  it('honours TOOL_EXEC_DELAY_MS on tool exec routes', async () => {
    const delayed = await listenAnalyzer({
      port: 0,
      anchor: ANCHOR,
      toolExecDelayMs: 80,
    });
    try {
      const t0 = Date.now();
      const res = await fetch(`${delayed.baseUrl}/v2/jvms/ns/pod/c/tools/get_jvm_info`);
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.jdk).toBe(21);
      expect(Date.now() - t0).toBeGreaterThanOrEqual(70);
    } finally {
      await delayed.close();
    }
  });

  function countFlameNodes(node) {
    return 1 + (node.children || []).reduce((n, c) => n + countFlameNodes(c), 0);
  }

  it('flame route returns v2 body with diverse categories', async () => {
    const { status, body } = await get('/v2/jvms/ns/pod/c/flame/cpu');
    expect(status).toBe(200);
    expect(body).toMatchObject({
      kind: 'cpu',
      n: 10_000,
      flags: [],
      window: { from: expect.any(String), to: expect.any(String) },
      root: {
        name: 'all',
        category: expect.any(String),
        self: expect.any(Number),
        total: expect.any(Number),
        children: expect.any(Array),
      },
    });
    expect(countFlameNodes(body.root)).toBeGreaterThanOrEqual(25);
    const cats = new Set();
    (function walk(n) {
      cats.add(n.category);
      (n.children || []).forEach(walk);
    })(body.root);
    expect(cats.has('app')).toBe(true);
    expect(cats.has('jdk')).toBe(true);
    expect(cats.has('jvm')).toBe(true);
    expect(cats.has('native')).toBe(true);
    expect(body).not.toHaveProperty('tree');
    expect(body).not.toHaveProperty('total');
  });

  it('returns 503 for stale thread routes after the threshold only', async () => {
    clock = ANCHOR + 10_000;
    expect((await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1')).status).toBe(200);
    expect((await get('/v2/jvms/ns/pod/c/charts/alloc_rate?start=1')).status).toBe(200);
    clock = ANCHOR + 26_000;
    expect((await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1')).status).toBe(503);
    expect((await get('/v2/jvms/ns/pod/c/query?group=threads&start=1')).status).toBe(503);
    expect((await get('/v2/jvms/ns/pod/c/charts/alloc_rate?start=1')).status).toBe(200);
  });
});
