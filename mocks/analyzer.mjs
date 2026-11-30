#!/usr/bin/env node
/**
 * Dev-only analyzer v2 stub. Default PORT 8799.
 * Shapes match v43 consumers (dashboard.js / charts.js).
 * Stale demo (off by default): STALE_AFTER_S=25 STALE_GROUP=thread
 * Stable incident ids: DUMMY_ANCHOR_MS (or process boot time).
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const GROUPS = [
  { group: 'cpu', state: 'critical', metric: 'cpu.throttled.pct', value: 42, normal: 8, unit: 'pct', vs_normal: 5.25 },
  { group: 'heap', state: 'warning', metric: 'heap.used.bytes', value: 1_800_000_000, normal: 1_200_000_000, unit: 'bytes', vs_normal: 1.5 },
  { group: 'gc', state: 'warning', metric: 'gc.pause.us', value: 180_000, normal: 40_000, unit: 'us', vs_normal: 4.5 },
  { group: 'metaspace', state: 'ok', metric: 'metaspace.used.bytes', value: 96_000_000, normal: 90_000_000, unit: 'bytes', vs_normal: 1.07 },
  { group: 'codecache', state: 'ok', metric: 'codecache.used.bytes', value: 48_000_000, normal: 45_000_000, unit: 'bytes', vs_normal: 1.07 },
  { group: 'nmt', state: 'unavailable', metric: 'nmt.total.bytes', value: null, normal: null, unit: 'bytes', vs_normal: null, flags: ['nmt_off'], reason: 'NMT is off' },
  { group: 'container', state: 'ok', metric: 'container.memory.used.bytes', value: 2_100_000_000, normal: 2_000_000_000, unit: 'bytes', vs_normal: 1.05 },
  { group: 'threads', state: 'critical', metric: 'threads.live.count', value: 220, normal: 80, unit: 'count', vs_normal: 2.75 },
  { group: 'locks', state: 'ok', metric: 'locks.contended.per_s', value: 12, normal: 10, unit: 'per_s', vs_normal: 1.2 },
  { group: 'vt', state: 'ok', metric: 'vt.pinned.per_s', value: 0.2, normal: 0.1, unit: 'per_s', vs_normal: 2.0 },
  { group: 'safepoint', state: 'ok', metric: 'safepoint.duration.us', value: 800, normal: 600, unit: 'us', vs_normal: 1.33 },
  { group: 'jit', state: 'ok', metric: 'jit.queue.count', value: 4, normal: 3, unit: 'count', vs_normal: 1.33 },
  { group: 'classes', state: 'ok', metric: 'classes.loaded.count', value: 12_400, normal: 12_000, unit: 'count', vs_normal: 1.03 },
  { group: 'socket', state: 'ok', metric: 'socket.read.us', value: 2_500, normal: 2_000, unit: 'us', vs_normal: 1.25 },
  { group: 'file', state: 'ok', metric: 'file.read.bytes_per_s', value: 120_000, normal: 100_000, unit: 'bytes_per_s', vs_normal: 1.2 },
  { group: 'exceptions', state: 'ok', metric: 'exceptions.thrown.per_s', value: 0.4, normal: 0.2, unit: 'per_s', vs_normal: 2.0 },
  { group: 'alloc', state: 'critical', metric: 'alloc.rate.bytes_per_s', value: 120_000_000, normal: 50_000_000, unit: 'bytes_per_s', vs_normal: 2.4 },
  { group: 'endpoint', state: 'ok', metric: 'endpoint.latency.us', value: 45_000, normal: 40_000, unit: 'us', vs_normal: 1.13 },
];

const CHART_BY_GROUP = {
  cpu: 'cpu_throttle',
  heap: 'heap_used',
  gc: 'gc_pause',
  metaspace: 'metaspace_used',
  codecache: 'codecache_used',
  nmt: 'nmt',
  container: 'container_memory',
  threads: 'thread_count',
  locks: 'locks',
  vt: 'vt_pinned',
  safepoint: 'safepoints',
  jit: 'jit_queue',
  classes: 'classes_loaded',
  socket: 'socket_read',
  file: 'file_read',
  exceptions: 'exceptions',
  alloc: 'alloc_rate',
  endpoint: 'endpoint_latency',
};

/** Human view titles aligned with v4.3 phrasing (Charts page). */
const CHART_TITLE_BY_GROUP = {
  cpu: 'CPU used vs the limit',
  heap: 'Heap used vs committed',
  gc: 'GC pauses',
  metaspace: 'Metaspace and class loading',
  codecache: 'Code cache',
  nmt: 'NMT by category',
  container: 'Memory vs the pod limit',
  threads: 'Threads over time',
  locks: 'Lock contention by monitor class',
  vt: 'Virtual thread pinning',
  safepoint: 'Safepoints',
  jit: 'JIT compilations and deopts',
  classes: 'Classes loaded',
  socket: 'Socket read latency',
  file: 'File I/O',
  exceptions: 'Exceptions by class',
  alloc: 'Allocation rate',
  endpoint: 'Endpoint latency',
};

function seriesPoints(anchor, base, amp, n = 30) {
  const step = 30_000;
  const start = anchor - 900_000;
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = start + i * step;
    const v = base + Math.sin(i / 4) * amp + (i > 24 ? amp * 0.4 : 0);
    out.push([t, Math.max(0, Math.round(v * 1000) / 1000)]);
  }
  return out;
}

export function createAnalyzerHandler({
  anchor = Number(process.env.DUMMY_ANCHOR_MS || Date.now()),
  staleAfterS = Number(process.env.STALE_AFTER_S || 0),
  staleGroup = process.env.STALE_GROUP || '',
  boot = Date.now(),
  now = () => Date.now(),
  toolExecDelayMs = Number(process.env.TOOL_EXEC_DELAY_MS || 0),
} = {}) {
  function json(res, code, body) {
    res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify(body));
  }

  function incidentId(type, i) {
    return `${type}-${anchor}-${i}`;
  }

  function incidents() {
    const cpuId = incidentId('cpu_throttling', 0);
    const poolId = incidentId('pool_saturation', 1);
    const pauseId = incidentId('long_pause', 2);
    const heapId = incidentId('heap_near_full', 3);
    return {
      incidents: [
        {
          id: cpuId,
          type: 'cpu_throttling',
          group: 'cpu',
          level: 'critical',
          status: 'open',
          t0: new Date(anchor - 90_000).toISOString(),
          t1: null,
          headline: 'Container CPU throttled hard for several windows',
          felt: 'Requests stalled while the cgroup quota burned',
          confidence: 'strong',
          how_bad: {
            headline: 'Throttled periods at 42% vs a normal 8%',
            score: 92,
            evidence: {
              worst: { value: 55, unit: 'pct', at: new Date(anchor - 45_000).toISOString(), band: { warning: 20, critical: 40 } },
              latest: { value: 42, unit: 'pct' },
            },
          },
          who: { name: 'orders-worker pool', share_pct: 61 },
          together: { related: [poolId], groups: [{ group: 'threads', vs_normal: 2.75 }, { group: 'alloc', vs_normal: 2.4 }] },
          where: [{ frame: 'com.acme.OrdersService.handle', share_pct: 42 }],
          todo: ['Raise CPU limit or cut hot path', 'Check recent deploy'],
          questions: {
            developer: ['Why is CPU throttling open?', 'Which threads burn the quota?'],
            expert: ['Is the throttle band set correctly for this profile?'],
          },
        },
        {
          id: poolId,
          type: 'pool_saturation',
          group: 'threads',
          level: 'critical',
          status: 'open',
          t0: new Date(anchor - 75_000).toISOString(),
          t1: null,
          headline: 'Worker pool saturated; queues backed up',
          felt: 'Thread pool at capacity',
          confidence: 'strong',
          how_bad: {
            headline: 'Live threads 220 vs normal 80',
            score: 88,
            evidence: {
              worst: { value: 240, unit: 'count', at: new Date(anchor - 30_000).toISOString() },
              latest: { value: 220, unit: 'count' },
            },
          },
          who: { name: 'http-worker', share_pct: 48 },
          together: { related: [cpuId], groups: [{ group: 'cpu', vs_normal: 5.25 }] },
          where: [{ frame: 'com.acme.db.Pool.acquire', share_pct: 31 }],
          todo: ['Increase pool size or shed load'],
          questions: {
            developer: ['Which pool is saturated?', 'Are callers blocking on I/O?'],
            expert: ['Compare with prior peak for this JVM'],
          },
        },
        {
          id: pauseId,
          type: 'long_pause',
          group: 'gc',
          level: 'warning',
          status: 'closed',
          t0: new Date(anchor - 180_000).toISOString(),
          t1: new Date(anchor - 150_000).toISOString(),
          headline: 'One GC pause blew the budget',
          felt: 'GC pause over budget',
          confidence: 'medium',
          how_bad: {
            headline: 'Pause peaked at 180 ms',
            score: 64,
            evidence: {
              worst: { value: 180_000, unit: 'us', at: new Date(anchor - 165_000).toISOString() },
              latest: { value: 12_000, unit: 'us' },
            },
          },
          who: { name: 'G1 Young', share_pct: 70 },
          together: { related: [heapId], groups: [{ group: 'heap', vs_normal: 1.5 }] },
          where: [{ frame: 'org.eclipse.jetty.server.HttpConnection', share_pct: 18 }],
          todo: ['Tune pause goal'],
          questions: {
            developer: ['What caused the long pause?'],
            expert: ['Was humongous allocation involved?'],
          },
        },
        {
          id: heapId,
          type: 'heap_near_full',
          group: 'heap',
          level: 'warning',
          status: 'closed',
          t0: new Date(anchor - 240_000).toISOString(),
          t1: new Date(anchor - 200_000).toISOString(),
          headline: 'Old gen climbed near the heap limit',
          felt: 'Heap pressure before the pause',
          confidence: 'medium',
          how_bad: {
            headline: 'Heap used 1.8 GiB vs normal 1.2 GiB',
            score: 70,
            evidence: {
              worst: { value: 1_900_000_000, unit: 'bytes', at: new Date(anchor - 210_000).toISOString() },
              latest: { value: 1_100_000_000, unit: 'bytes' },
            },
          },
          who: { name: 'old generation', share_pct: 80 },
          together: { related: [pauseId], groups: [{ group: 'gc', vs_normal: 4.5 }] },
          where: [{ frame: 'com.acme.OrdersService.handle', share_pct: 28 }],
          todo: ['Check retention in caches'],
          questions: {
            developer: ['What retained the old gen?'],
            expert: ['Estimate time to limit from the trend'],
          },
        },
      ],
    };
  }

  function report() {
    const list = incidents().incidents;
    const groups = GROUPS.map((g) => {
      const open = list.filter((i) => i.group === g.group && i.status === 'open').map((i) => i.id);
      return { ...g, open_incidents: open, stat: 'avg' };
    });
    return {
      window: {
        from: new Date(anchor - 900_000).toISOString(),
        to: new Date(anchor).toISOString(),
      },
      jdk: 21,
      groups,
    };
  }

  function isStaleMatch(haystack) {
    if (!staleAfterS || !staleGroup) return false;
    if ((now() - boot) / 1000 <= staleAfterS) return false;
    return String(haystack || '').includes(staleGroup);
  }

  function chartBody(id) {
    const group = Object.entries(CHART_BY_GROUP).find(([, cid]) => cid === id)?.[0]
      || GROUPS.find((g) => id.includes(g.group))?.group
      || 'alloc';
    const g = GROUPS.find((x) => x.group === group) || GROUPS.find((x) => x.group === 'alloc');
    const isBytes = (g.unit || '').includes('bytes');
    const base = g.value == null ? 0 : g.value;
    const amp = base * 0.15 || 1;
    const points = seriesPoints(anchor, base, amp);
    return {
      window: report().window,
      summary: `${CHART_TITLE_BY_GROUP[g.group] || g.group}: ${base}${g.unit === 'pct' ? '%' : g.unit ? ` ${g.unit}` : ''}`,
      metric: g.metric,
      unit: g.unit,
      value: g.value,
      stat: 'avg',
      series: [{ metric: g.metric, unit: g.unit, points }],
      trend: isBytes
        ? { slope_per_h: base * 0.1, unit: g.unit, significant: true, line: points.slice(-8) }
        : null,
    };
  }

  /** Analyzer v2 flame body — ≥25 nodes across app/jdk/jvm/native; ~38% app self for takeaway. */
  function flameBody(kind, window) {
    const n = (name, category, total, self, children = []) => ({ name, category, self, total, children });
    const leaf = (name, category, total, self = total) => n(name, category, total, self);
    const root = n('all', 'jdk', 10_000, 0, [
      n('com.acme.OrdersService.handle', 'app', 3_900, 0, [
        leaf('com.acme.OrdersService.validate', 'app', 1_050),
        leaf('com.acme.OrdersService.enrich', 'app', 880),
        n('com.acme.db.Pool.acquire', 'app', 820, 0, [
          leaf('com.acme.db.Pool.wait', 'app', 420),
          leaf('com.acme.db.Conn.prepare', 'app', 400),
        ]),
        leaf('com.acme.metrics.Timer.record', 'app', 650),
        leaf('com.acme.OrdersService.persist', 'app', 580),
      ]),
      n('org.eclipse.jetty.server.HttpConnection.onFillable', 'jdk', 2_200, 0, [
        n('org.eclipse.jetty.io.ChannelEndPoint.fill', 'jdk', 1_100, 0, [
          leaf('sun.nio.ch.SocketDispatcher.read0', 'jdk', 580),
          leaf('java.nio.DirectByteBuffer.<init>', 'jdk', 520),
        ]),
        leaf('org.eclipse.jetty.http.HttpParser.parse', 'jdk', 650),
        leaf('org.eclipse.jetty.server.AsyncContentProducer.produce', 'jdk', 450),
      ]),
      n('java.lang.Thread.run', 'jdk', 1_400, 0, [
        n('java.util.concurrent.ThreadPoolExecutor$Worker.run', 'jdk', 860, 0, [
          leaf('java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire', 'jdk', 440),
          leaf('java.util.concurrent.ScheduledThreadPoolExecutor$DelayedWorkQueue.take', 'jdk', 420),
        ]),
        leaf('java.lang.Thread.sleep', 'jdk', 540),
      ]),
      n('PSParallelCompact::invoke', 'jvm', 1_100, 0, [
        leaf('PSParallelCompact::compact', 'jvm', 620),
        leaf('G1CollectedHeap::do_collection_pause_at_safepoint', 'jvm', 480),
      ]),
      n('libjvm.so.CompileBroker::compiler_thread_loop', 'jvm', 1_000, 0, [
        n('CompileBroker::invoke_compiler_on_method', 'jvm', 520, 0, [
          leaf('Compile::Compile', 'jvm', 290),
          leaf('C2Compiler::compile_method', 'jvm', 230),
        ]),
        leaf('java_lang_Throwable::fill_in_stack_trace', 'jvm', 480),
      ]),
      n('libc.so.6.epoll_wait', 'native', 1_000, 0, [
        leaf('libpthread.so.0.pthread_cond_wait', 'native', 520),
        leaf('librt.so.1.clock_gettime', 'native', 480),
      ]),
    ]);
    return {
      kind: kind === 'flame' ? 'cpu' : (kind || 'cpu'),
      window: window || report().window,
      n: 10_000,
      flags: [],
      root,
    };
  }

  function queryBody(u) {
    const metric = u.searchParams.get('metric') || '';
    const group = u.searchParams.get('group') || '';
    const g = GROUPS.find((x) => x.group === group)
      || GROUPS.find((x) => metric && x.metric === metric)
      || GROUPS.find((x) => metric && metric.includes(x.group))
      || GROUPS[0];
    const points = seriesPoints(anchor, g.value || 10, (g.value || 10) * 0.1).map(([t, v]) => ({ t, v }));
    if (g.group === 'endpoint' || metric.includes('endpoint')) {
      return {
        metric: g.metric,
        unit: g.unit,
        stat: 'avg',
        rows: [
          { key: 'POST /orders', value: 52_000, share_pct: 40 },
          { key: 'GET /health', value: 1_200, share_pct: 5 },
          { key: 'GET /catalog', value: 28_000, share_pct: 22 },
        ],
      };
    }
    return {
      metric: g.metric,
      unit: g.unit,
      stat: 'avg',
      value: g.value,
      points,
    };
  }

  return function handler(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,POST,OPTIONS',
        'access-control-allow-headers': '*',
      });
      return res.end();
    }
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/v2/workloads') {
      return json(res, 200, [{
        ns: 'fulfillment', pod: 'orders-worker-0', container: 'orders-worker', cluster: 'demo',
        jvms: [{
          start: new Date(anchor - 3_600_000).toISOString(),
          jdk: 21,
          profile: 'prod',
          first: new Date(anchor - 3_600_000).toISOString(),
          last: new Date(now()).toISOString(),
        }],
      }]);
    }
    if (u.pathname.endsWith('/report')) return json(res, 200, report());
    if (u.pathname.endsWith('/timeline')) {
      return json(res, 200, {
        window: report().window,
        lanes: GROUPS.filter((g) => g.state !== 'ok' && g.state !== 'unavailable').map((g) => ({
          group: g.group,
          state: g.state,
          segments: [{
            from: new Date(anchor - 120_000).toISOString(),
            to: new Date(anchor).toISOString(),
            state: g.state,
          }],
        })),
        incidents: incidents().incidents,
      });
    }
    if (/\/incidents\/[^/]+$/.test(u.pathname)) {
      const id = decodeURIComponent(u.pathname.split('/').pop());
      const hit = incidents().incidents.find((i) => i.id === id) || incidents().incidents[0];
      return json(res, 200, hit);
    }
    if (u.pathname.endsWith('/incidents')) return json(res, 200, incidents());
    if (u.pathname.endsWith('/charts')) {
      return json(res, 200, {
        charts: GROUPS.map((g) => ({
          id: CHART_BY_GROUP[g.group],
          title: CHART_TITLE_BY_GROUP[g.group] || g.group,
          group: g.group,
          availability: g.state === 'unavailable' ? 'nmt_off' : 'available',
          views: [{ id: 'time', title: 'Over time' }],
        })),
      });
    }
    if (u.pathname.includes('/charts/')) {
      const id = u.pathname.split('/').pop();
      if (isStaleMatch(id)) return json(res, 503, { error: 'stale', message: 'simulated stale' });
      return json(res, 200, chartBody(id));
    }
    if (u.pathname.includes('/query')) {
      const hay = `${u.searchParams.get('group') || ''} ${u.searchParams.get('metric') || ''} ${u.search}`;
      if (isStaleMatch(hay)) return json(res, 503, { error: 'stale', message: 'simulated stale' });
      return json(res, 200, queryBody(u));
    }
    if (u.pathname.includes('/flame/')) {
      const kind = u.pathname.split('/').pop();
      if (isStaleMatch(kind)) return json(res, 503, { error: 'stale', message: 'simulated stale' });
      return json(res, 200, flameBody(kind, report().window));
    }
    if (u.pathname.endsWith('/frames')) {
      return json(res, 200, {
        frames: [
          { frame: 'com.acme.OrdersService.handle', pct: 42, kind: 'Your code', share_pct: 42 },
          { frame: 'com.acme.OrdersService.validate', pct: 11, kind: 'Your code', share_pct: 11 },
          { frame: 'java.util.HashMap.put', pct: 9, kind: 'JDK', share_pct: 9 },
          { frame: 'jdk.internal.misc.Unsafe', pct: 7, kind: 'JDK', share_pct: 7 },
          { frame: 'org.eclipse.jetty.server.HttpConnection', pct: 6, kind: 'JDK', share_pct: 6 },
          { frame: '[native]', pct: 5, kind: 'Native', share_pct: 5 },
          { frame: 'com.acme.db.Pool.acquire', pct: 4, kind: 'Your code', share_pct: 4 },
          { frame: 'io.netty.buffer.PooledByteBufAllocator', pct: 3, kind: 'JDK', share_pct: 3 },
          { frame: 'com.acme.metrics.Timer', pct: 2, kind: 'Your code', share_pct: 2 },
          { frame: 'sun.nio.ch.IOUtil', pct: 1, kind: 'JDK', share_pct: 1 },
        ],
      });
    }
    if (u.pathname.endsWith('/tools') || u.pathname === '/v2/tools') {
      return json(res, 200, { tools: [{ name: 'get_jvm_info', description: 'JVM info' }] });
    }
    if (u.pathname.includes('/tools/get_jvm_info')) {
      const reply = () => json(res, 200, { jdk: 21, gc: { old: 'G1Old', young: 'G1Young' }, profile: 'prod' });
      if (toolExecDelayMs > 0) {
        setTimeout(reply, toolExecDelayMs);
        return undefined;
      }
      return reply();
    }
    if (u.pathname.endsWith('/questions/starters') || u.pathname.includes('/starters')) {
      return json(res, 200, { developer: ['What is the worst incident?'], expert: ['Explain the GC pause'] });
    }
    if (u.pathname.includes('/stream')) {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-cache' });
      const t = setInterval(() => { res.write('event: window\ndata: {}\n\n'); }, 5000);
      req.on('close', () => clearInterval(t));
      return undefined;
    }
    return json(res, 404, { error: 'not_found', message: u.pathname });
  };
}

export function listenAnalyzer({
  port = Number(process.env.PORT || 8799),
  host = '127.0.0.1',
  ...opts
} = {}) {
  const server = http.createServer(createAnalyzerHandler(opts));
  return new Promise((resolve, reject) => {
    server.listen(port, host, () => {
      const addr = server.address();
      resolve({
        server,
        port: addr.port,
        baseUrl: `http://${host}:${addr.port}`,
        close: () => new Promise((ok, bad) => server.close((e) => (e ? bad(e) : ok()))),
      });
    });
    server.on('error', reject);
  });
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const port = Number(process.env.PORT || 8799);
  listenAnalyzer({ port }).then(({ baseUrl }) => {
    console.log(`mock analyzer on ${baseUrl}`);
  });
}
