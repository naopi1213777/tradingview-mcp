import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../src/cli/index.js', import.meta.url));

function checkPine(source) {
  const stdout = execFileSync(process.execPath, [cli, 'pine', 'check'], {
    input: source,
    encoding: 'utf-8',
    timeout: 15000,
  });
  return JSON.parse(stdout);
}

describe('CLI — pine check (server compile)', () => {
  it('compiles valid Pine Script', () => {
    const source = '//@version=6\nindicator("test")\nplot(close)';
    const result = checkPine(source);
    assert.equal(result.success, true);
    assert.equal(result.compiled, true);
  });

  it('returns errors for invalid Pine Script', () => {
    const source = '//@version=6\nindicator("test")\nplot(nonexistent_var)';
    const result = checkPine(source);
    assert.equal(result.compiled, false);
    assert.ok(result.error_count > 0);
  });
});
