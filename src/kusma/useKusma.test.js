import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'useKusma.js'), 'utf8');

describe('useKusma jvm wiring', () => {
  it('passes jvm: jvmRef(selected) into runKusma', () => {
    expect(src).toMatch(/jvm:\s*jvmRef\(s\.selected\)/);
    expect(src).toMatch(/import\s*\{[^}]*jvmRef[^}]*\}\s*from\s*['"]\.\.\/app\/core\.js['"]/);
  });
});
