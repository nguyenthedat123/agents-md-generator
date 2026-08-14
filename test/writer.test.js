import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { writeOutput } from '../src/writer.js';

async function makeTmpDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'agentsmd-test-'));
}

test('writeOutput writes AGENTS.md when it does not exist yet', async () => {
  const dir = await makeTmpDir();
  await writeOutput(dir, '# AGENTS.md\n\nsome content\n', {});
  const written = await fs.readFile(path.join(dir, 'AGENTS.md'), 'utf8');
  assert.match(written, /some content/);
});

test('writeOutput refuses to overwrite an existing file without --force', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), 'existing', 'utf8');
  const originalExitCode = process.exitCode;

  await writeOutput(dir, 'new content', {});

  assert.equal(process.exitCode, 1);
  process.exitCode = originalExitCode;
  const content = await fs.readFile(path.join(dir, 'AGENTS.md'), 'utf8');
  assert.equal(content, 'existing');
});

test('writeOutput overwrites an existing file with --force', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), 'existing', 'utf8');

  await writeOutput(dir, 'new content', { force: true });

  const content = await fs.readFile(path.join(dir, 'AGENTS.md'), 'utf8');
  assert.equal(content, 'new content');
});

test('writeOutput --dry-run does not write a file', async () => {
  const dir = await makeTmpDir();

  await writeOutput(dir, 'preview content', { dryRun: true });

  await assert.rejects(fs.readFile(path.join(dir, 'AGENTS.md'), 'utf8'));
});
