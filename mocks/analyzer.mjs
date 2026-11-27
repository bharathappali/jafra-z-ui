#!/usr/bin/env node
/**
 * Dev-only analyzer v2 stub. Default PORT 8799.
 * Stale demo (off by default): STALE_AFTER_S=25 STALE_GROUP=thread
 *   → matching /charts/* and /query return 503 after N seconds.
 * Stable incident ids: DUMMY_ANCHOR_MS (or process boot time).
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';

export function createAnalyzerHandler({
  anchor = Number(process.env.DUMMY_ANCHOR_MS || Date.now()),
  staleAfterS = Number(process.env.STALE_AFTER_S || 0),
  staleGroup = process.env.STALE_GROUP || '',
  boot = Date.now(),
  now = () => Date.now(),
} = {}) {
  function json(res, code, body) {
    res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
    res.end(JSON.stringify(body));
  }

  function incidentId(type, i) {
    return `${type}-${anchor}-${i}`;
  }

  function incidents() {
    return {
      incidents: [
        {
          id: incidentId('alloc_spike', 0),
          type: 'alloc_spike',
          group: 'alloc',
          level: 'critical',
          status: 'open',
          t0: new Date(anchor - 60_000).toISOString(),
          felt: 'Allocation rate jumped',
          confidence: 'high',
          todo: ['Check allocator hot path', 'Review recent deploy'],
          where: [{ frame: 'com.acme.OrdersService.handle', pct: 42, kind: 'Your code' }],
        },
        {
          id: incidentId('long_pause', 1),
          type: 'long_pause',
          group: 'gc',
          level: 'warning',
          status: 'closed',
          t0: new Date(anchor - 120_000).toISOString(),
          t1: new Date(anchor - 90_000).toISOString(),
          felt: 'GC pause over budget',
          confidence: 'medium',
          todo: ['Tune pause goal'],
          where: [{ frame: 'org.eclipse.jetty.server.HttpConnection', pct: 18, kind: 'JDK' }],
        },
      ],
    };
  }

  function report() {
    return {
      window: 'last 15m',
      groups: [
        { id: 'alloc', name: 'Allocation', group: 'alloc', state: 'critical', vs_normal: 2.4, value: 120, normal: 50, metric: 'B/s', incident_count: 1, kpi: '2.4× normal' },
        { id: 'gc', name: 'GC', group: 'gc', state: 'warning', vs_normal: 1.6, value: 80, normal: 50, metric: 'ms', incident_count: 1, kpi: '1.6× normal' },
        { id: 'threads', name: 'Threads', group: 'threads', state: 'ok', vs_normal: 1.0, value: 52, normal: 50, metric: 'count', incident_count: 0, kpi: 'live 52' },
        { id: 'cpu', name: 'CPU', group: 'cpu', state: 'ok', vs_normal: 1.1, value: 44, normal: 40, metric: '%', incident_count: 0 },
        { id: 'heap', name: 'Heap', group: 'heap', state: 'ok', vs_normal: 1.0, value: 512, normal: 500, metric: 'MiB', incident_count: 0 },
        { id: 'nmt', name: 'NMT', group: 'nmt', state: 'unavailable', reason: 'NMT off', incident_count: 0 },
      ],
    };
  }

  function isStaleMatch(haystack) {
    if (!staleAfterS || !staleGroup) return false;
    if ((now() - boot) / 1000 <= staleAfterS) return false;
    return String(haystack || '').includes(staleGroup);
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
        window: { from: new Date(anchor - 900_000).toISOString(), to: new Date(anchor).toISOString() },
        lanes: [
          { group: 'alloc', state: 'critical', segments: [{ from: new Date(anchor - 60_000).toISOString(), to: new Date(anchor).toISOString(), state: 'critical' }] },
          { group: 'gc', state: 'warning', segments: [{ from: new Date(anchor - 120_000).toISOString(), to: new Date(anchor - 90_000).toISOString(), state: 'warning' }] },
        ],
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
        charts: [
          { id: 'alloc_rate', title: 'Allocation rate', group: 'alloc', jfr_source: 'ObjectAllocationSample' },
          { id: 'thread_count', title: 'Thread count', group: 'threads' },
          { id: 'nmt', title: 'NMT', group: 'nmt', unavailable: true, reason: 'NMT off' },
        ],
      });
    }
    if (u.pathname.includes('/charts/')) {
      const id = u.pathname.split('/').pop();
      if (isStaleMatch(id)) {
        return json(res, 503, { error: 'stale', message: 'simulated stale' });
      }
      const isBytes = id.includes('alloc') || id.includes('heap');
      return json(res, 200, {
        summary: isBytes ? 'Allocation 120 MiB/s' : 'Threads live 52',
        series: [{ name: id, latest: isBytes ? 120 : 52, min: 40, max: 130, normal: 50 }],
        trend: isBytes ? { slope: 12, unit: 'bytes/h' } : null,
        value: isBytes ? 120 : 52,
        unit: isBytes ? 'MiB/s' : 'count',
      });
    }
    if (u.pathname.endsWith('/query') || u.pathname.includes('/query?') || u.pathname.includes('/query')) {
      const group = u.searchParams.get('group') || u.searchParams.get('metric') || u.searchParams.get('chart') || '';
      if (isStaleMatch(group) || isStaleMatch(u.search)) {
        return json(res, 503, { error: 'stale', message: 'simulated stale' });
      }
      return json(res, 200, { rows: [], group });
    }
    if (u.pathname.includes('/flame/')) {
      const kind = u.pathname.split('/').pop();
      if (isStaleMatch(kind)) {
        return json(res, 503, { error: 'stale', message: 'simulated stale' });
      }
      return json(res, 200, {
        total: 1000,
        tree: ['root', 1000, [['com.acme.OrdersService', 400, [], '', 'com.acme.OrdersService'], ['java.lang.Thread', 200, [], '', 'java.lang.Thread']], '', 'root'],
      });
    }
    if (u.pathname.endsWith('/frames')) {
      return json(res, 200, {
        frames: [
          { frame: 'com.acme.OrdersService.handle', pct: 42, kind: 'Your code' },
          { frame: 'com.acme.OrdersService.validate', pct: 11, kind: 'Your code' },
          { frame: 'java.util.HashMap.put', pct: 9, kind: 'JDK' },
          { frame: 'jdk.internal.misc.Unsafe', pct: 7, kind: 'JDK' },
          { frame: 'org.eclipse.jetty.server.HttpConnection', pct: 6, kind: 'JDK' },
          { frame: '[native]', pct: 5, kind: 'Native' },
          { frame: 'com.acme.db.Pool.acquire', pct: 4, kind: 'Your code' },
          { frame: 'io.netty.buffer.PooledByteBufAllocator', pct: 3, kind: 'JDK' },
          { frame: 'com.acme.metrics.Timer', pct: 2, kind: 'Your code' },
          { frame: 'sun.nio.ch.IOUtil', pct: 1, kind: 'JDK' },
        ],
      });
    }
    if (u.pathname.endsWith('/tools') || u.pathname === '/v2/tools') {
      return json(res, 200, { tools: [{ name: 'get_jvm_info', description: 'JVM info' }] });
    }
    if (u.pathname.endsWith('/questions/starters') || u.pathname.includes('/tools/get_jvm_info')) {
      return json(res, 200, u.pathname.includes('starters')
        ? { developer: ['What is the worst incident?'], expert: ['Explain the GC pause'] }
        : { jdk: 21, gc: 'G1' });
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
