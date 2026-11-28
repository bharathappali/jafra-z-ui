#!/usr/bin/env node
/** Spawn committed mocks + Vite with VITE_* pointed at localhost stubs. */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const analyzer = join(root, 'mocks/analyzer.mjs');
const llm = join(root, 'mocks/llm.mjs');
const viteJs = join(root, 'node_modules/vite/bin/vite.js');

if (!existsSync(analyzer) || !existsSync(llm)) {
  console.error('Missing mocks/analyzer.mjs or mocks/llm.mjs');
  process.exit(1);
}
if (!existsSync(viteJs)) {
  console.error('Missing node_modules/vite — run npm install');
  process.exit(1);
}

const vitePort = String(process.env.PORT_VITE || process.env.DEV_PORT || 5173);

const viteEnv = {
  ...process.env,
  VITE_ANALYZER_URL: 'http://127.0.0.1:8799',
  VITE_LAYA_URL: 'http://127.0.0.1:8800',
  VITE_JAFRAZ_URL: 'http://127.0.0.1:8801',
};

const kids = [
  {
    name: 'analyzer',
    child: spawn(process.execPath, [analyzer], {
      stdio: 'inherit',
      env: { ...process.env, PORT: '8799' },
      cwd: root,
    }),
  },
  {
    name: 'llm',
    child: spawn(process.execPath, [llm], {
      stdio: 'inherit',
      env: { ...process.env, LAYA_PORT: '8800', JAFRAZ_PORT: '8801' },
      cwd: root,
    }),
  },
  {
    name: 'vite',
    child: spawn(process.execPath, [viteJs, '--port', vitePort, '--strictPort', '--host', '127.0.0.1'], {
      stdio: 'inherit',
      env: viteEnv,
      cwd: root,
    }),
  },
];

console.log(`dev:mock → analyzer :8799, Laya :8800, Jafra Z :8801 + Vite :${vitePort}`);
console.log('VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801');
console.log(`Open http://127.0.0.1:${vitePort}/`);

let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const { child } of kids) {
    try { child.kill('SIGTERM'); } catch { /* ignore */ }
  }
  process.exit(code);
}

for (const { name, child } of kids) {
  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    const why = signal ? `signal ${signal}` : `code ${code}`;
    console.error(`dev:mock: ${name} exited (${why}). Is port already in use?`);
    shutdown(code || 1);
  });
  child.on('error', (err) => {
    if (shuttingDown) return;
    console.error(`dev:mock: failed to start ${name}:`, err.message);
    shutdown(1);
  });
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => shutdown(0));
}
