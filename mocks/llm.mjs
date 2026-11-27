#!/usr/bin/env node
/**
 * Dev-only Laya (default 8800) and Jafra Z (default 8801) stubs.
 * First chat completion ends at tool_calls; answer streams on the follow-up with tool results.
 * SSE answers keep newlines (split on line boundaries).
 */
import http from 'node:http';
import { fileURLToPath } from 'node:url';

export function createLayaHandler() {
  function cors(res) {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS');
    res.setHeader('access-control-allow-headers', '*');
  }
  function json(res, code, body) {
    cors(res);
    res.writeHead(code, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  }
  function readBody(req) {
    return new Promise((ok) => {
      const chunks = [];
      req.on('data', (d) => chunks.push(d));
      req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    });
  }
  return async function handler(req, res) {
    if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
    if (req.url === '/healthz' || req.url?.startsWith('/healthz')) return json(res, 200, { ok: true });
    if ((req.url === '/route' || req.url?.startsWith('/route')) && req.method === 'POST') {
      await readBody(req);
      return json(res, 200, { route: 'jafra_z' });
    }
    return json(res, 404, { error: 'not_found' });
  };
}

function hasToolResult(body) {
  try {
    const parsed = JSON.parse(body || '{}');
    const msgs = parsed.messages || [];
    return msgs.some((m) => m.role === 'tool' || m.tool_call_id || (Array.isArray(m.content) && m.content.some?.((c) => c.type === 'tool_result')));
  } catch {
    return /"role"\s*:\s*"tool"|tool_call_id|tool_result/.test(body || '');
  }
}

export function createJafrazHandler({ toolDelayMs = Number(process.env.TOOL_DELAY_MS || 200) } = {}) {
  function cors(res) {
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('access-control-allow-methods', 'GET,POST,OPTIONS');
    res.setHeader('access-control-allow-headers', '*');
  }
  function json(res, code, body) {
    cors(res);
    res.writeHead(code, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  }
  function readBody(req) {
    return new Promise((ok) => {
      const chunks = [];
      req.on('data', (d) => chunks.push(d));
      req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
    });
  }
  return async function handler(req, res) {
    if (req.method === 'OPTIONS') { cors(res); res.writeHead(204); return res.end(); }
    if (req.url === '/health' || req.url?.startsWith('/health')) return json(res, 200, { status: 'ok' });
    if ((req.url === '/v1/chat/completions' || req.url?.startsWith('/v1/chat/completions')) && req.method === 'POST') {
      const raw = await readBody(req);
      cors(res);
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });

      if (!hasToolResult(raw)) {
        await new Promise((r) => setTimeout(r, toolDelayMs));
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { reasoning_content: 'Checking the incident window.\n' } }] })}\n\n`);
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'call_1', function: { name: 'get_jvm_info', arguments: '{}' } }] } }] })}\n\n`);
        res.write(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'tool_calls' }] })}\n\n`);
        res.write('data: [DONE]\n\n');
        return res.end();
      }

      await new Promise((r) => setTimeout(r, toolDelayMs));
      const answer = '## Summary\n\n- Allocation is elevated\n- GC pause was brief\n\nNext: inspect the top frame.';
      for (const part of answer.split(/(?<=\n)/)) {
        res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }] })}\n\n`);
      res.write('data: [DONE]\n\n');
      return res.end();
    }
    return json(res, 404, { error: 'not_found' });
  };
}

function listen(handler, port, host = '127.0.0.1') {
  const server = http.createServer(handler);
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

export function listenLaya({ port = Number(process.env.LAYA_PORT || 8800) } = {}) {
  return listen(createLayaHandler(), port);
}

export function listenJafraz({ port = Number(process.env.JAFRAZ_PORT || 8801), toolDelayMs } = {}) {
  return listen(createJafrazHandler({ toolDelayMs }), port);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const layaPort = Number(process.env.LAYA_PORT || 8800);
  const jafrazPort = Number(process.env.JAFRAZ_PORT || 8801);
  Promise.all([listenLaya({ port: layaPort }), listenJafraz({ port: jafrazPort })]).then(([laya, jafraz]) => {
    console.log(`mock Laya on ${laya.baseUrl}`);
    console.log(`mock Jafra Z on ${jafraz.baseUrl}`);
  });
}
