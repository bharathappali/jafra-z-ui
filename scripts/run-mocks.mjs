#!/usr/bin/env node
/** Start Phase 10 mocks from do_not_commit/mocks (gitignored sources). */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const analyzer = join(root, 'do_not_commit/mocks/analyzer.mjs');
const llm = join(root, 'do_not_commit/mocks/llm.mjs');

if (!existsSync(analyzer) || !existsSync(llm)) {
  console.error('Missing do_not_commit/mocks/analyzer.mjs or llm.mjs (gitignored). Create them per docs/astryx-port/PLAN.md Phase 10.');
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
