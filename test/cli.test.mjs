// The CLI's --json output has to survive a pipe (`npx onpush-census . --json | jq`). Writes to a pipe
// beyond its buffer (64 KB) are asynchronous, so exiting right after a large write loses the tail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../bin/onpush-census.mjs', import.meta.url));
const fixtures = fileURLToPath(new URL('./fixtures/patterns', import.meta.url));

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.resume();
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out }));
  });
}

test('--json output is complete when stdout is a pipe', async () => {
  const { code, out } = await run([fixtures, '--json']);
  assert.equal(code, 0);
  assert.ok(out.length > 65536, `the fixture output must exceed one pipe buffer to test this (${out.length} bytes)`);
  const json = JSON.parse(out);
  assert.equal(json.totals.components, 203);
});
