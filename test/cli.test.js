import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.join(__dirname, '..', 'bin', 'cli.js');

test('CLI reports a friendly error when the target path does not exist', () => {
  const missingDir = path.join(os.tmpdir(), `agentsmd-does-not-exist-${Date.now()}`);

  let error;
  try {
    execFileSync(process.execPath, [cliPath, missingDir], { stdio: 'pipe' });
  } catch (err) {
    error = err;
  }

  assert.ok(error, 'expected the CLI to exit with a non-zero code');
  assert.equal(error.status, 1);
  assert.match(error.stderr.toString(), /is not a directory or does not exist/);
});

test('CLI reports a friendly error when the target path is a file, not a directory', () => {
  let error;
  try {
    execFileSync(process.execPath, [cliPath, cliPath], { stdio: 'pipe' });
  } catch (err) {
    error = err;
  }

  assert.ok(error, 'expected the CLI to exit with a non-zero code');
  assert.equal(error.status, 1);
  assert.match(error.stderr.toString(), /is not a directory or does not exist/);
});

test('CLI --version prints a version number', () => {
  const output = execFileSync(process.execPath, [cliPath, '--version'], { stdio: 'pipe' }).toString();
  assert.match(output.trim(), /^\d+\.\d+\.\d+$/);
});
