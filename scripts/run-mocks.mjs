#!/usr/bin/env node
/** Start committed mocks from mocks/ (analyzer 8799, Laya 8800, Jafra Z 8801). */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const analyzer = join(root, 'mocks/analyzer.mjs');
const llm = join(root, 'mocks/llm.mjs');

if (!existsSync(analyzer) || !existsSync(llm)) {
  console.error('Missing mocks/analyzer.mjs or mocks/llm.mjs');
  process.exit(1);
}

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
];

console.log('VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801');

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
    console.error(`mocks: ${name} exited (${why}). Is port already in use?`);
    shutdown(code || 1);
  });
  child.on('error', (err) => {
    if (shuttingDown) return;
    console.error(`mocks: failed to start ${name}:`, err.message);
    shutdown(1);
  });
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => shutdown(0));
}
