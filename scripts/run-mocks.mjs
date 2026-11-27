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
  spawn(process.execPath, [analyzer], { stdio: 'inherit', env: { ...process.env, PORT: '8799' } }),
  spawn(process.execPath, [llm], { stdio: 'inherit', env: { ...process.env, LAYA_PORT: '8800', JAFRAZ_PORT: '8801' } }),
];

console.log('VITE_ANALYZER_URL=http://127.0.0.1:8799 VITE_LAYA_URL=http://127.0.0.1:8800 VITE_JAFRAZ_URL=http://127.0.0.1:8801');

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { kids.forEach((k) => k.kill(sig)); process.exit(0); });
}
