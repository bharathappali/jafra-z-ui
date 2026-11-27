#!/usr/bin/env node
/** Spawn committed mocks + Vite with VITE_* pointed at localhost stubs. */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const analyzer = join(root, 'mocks/analyzer.mjs');
const llm = join(root, 'mocks/llm.mjs');
const viteBin = join(root, 'node_modules/.bin/vite');

if (!existsSync(analyzer) || !existsSync(llm)) {
  console.error('Missing mocks/analyzer.mjs or mocks/llm.mjs');
  process.exit(1);
}
if (!existsSync(viteBin)) {
  console.error('Missing node_modules/.bin/vite — run npm install');
  process.exit(1);
}

const env = {
  ...process.env,
  PORT: '8799',
  LAYA_PORT: '8800',
  JAFRAZ_PORT: '8801',
  VITE_ANALYZER_URL: 'http://127.0.0.1:8799',
  VITE_LAYA_URL: 'http://127.0.0.1:8800',
  VITE_JAFRAZ_URL: 'http://127.0.0.1:8801',
};

const vitePort = String(process.env.PORT_VITE || process.env.DEV_PORT || 5173);

const kids = [
  spawn(process.execPath, [analyzer], { stdio: 'inherit', env, cwd: root }),
  spawn(process.execPath, [llm], { stdio: 'inherit', env, cwd: root }),
  spawn(viteBin, ['--port', vitePort, '--strictPort'], { stdio: 'inherit', env, cwd: root }),
];

console.log(`dev:mock → analyzer :8799, Laya :8800, Jafra Z :8801 + Vite :${vitePort}`);
console.log('VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801');

function shutdown(sig) {
  kids.forEach((k) => {
    try { k.kill(sig); } catch { /* ignore */ }
  });
  process.exit(0);
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => shutdown(sig));
}
