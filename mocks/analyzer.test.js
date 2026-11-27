import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { listenAnalyzer } from './analyzer.mjs';

const ANCHOR = 1_700_000_000_000;

describe('mock analyzer', () => {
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

  it('serves workloads', async () => {
    const { status, body } = await get('/v2/workloads');
    expect(status).toBe(200);
    expect(Array.isArray(body)).toBe(true);
    expect(body[0].ns).toBe('fulfillment');
  });

  it('keeps incident ids stable across later calls', async () => {
    const a = await get('/v2/jvms/ns/pod/c/incidents?start=1');
    clock = ANCHOR + 6_000;
    const b = await get('/v2/jvms/ns/pod/c/incidents?start=1');
    expect(a.body.incidents.map((i) => i.id)).toEqual(b.body.incidents.map((i) => i.id));
    expect(a.body.incidents[0].id).toBe(`alloc_spike-${ANCHOR}-0`);
  });

  it('puts trend only on byte charts', async () => {
    const threads = await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1');
    const alloc = await get('/v2/jvms/ns/pod/c/charts/alloc_rate?start=1');
    expect(threads.body.trend).toBeNull();
    expect(alloc.body.trend).toEqual({ slope: 12, unit: 'bytes/h' });
  });

  it('returns 503 for stale thread charts after the threshold', async () => {
    clock = ANCHOR + 10_000;
    const early = await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1');
    expect(early.status).toBe(200);
    clock = ANCHOR + 26_000;
    const late = await get('/v2/jvms/ns/pod/c/charts/thread_count?start=1');
    expect(late.status).toBe(503);
    expect(late.body.error).toBe('stale');
  });

  it('returns 503 for stale thread query after the threshold', async () => {
    clock = ANCHOR + 26_000;
    const late = await get('/v2/jvms/ns/pod/c/query?group=threads&start=1');
    expect(late.status).toBe(503);
  });
});
