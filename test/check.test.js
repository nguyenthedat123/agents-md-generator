import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { computeMetadataHash, buildMarker, extractMarkerHash } from '../src/hash.js';
import { checkUpToDate } from '../src/check.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cliPath = path.join(__dirname, '..', 'bin', 'cli.js');
const nodeFixture = path.join(__dirname, '..', 'examples', 'sample-node-project');

async function makeTmpDir(prefix = 'agentsmd-check-') {
  return fs.mkdtemp(path.join(os.tmpdir(), prefix));
}

async function makeTmpProjectCopy() {
  const dir = await makeTmpDir();
  await fs.cp(nodeFixture, dir, { recursive: true });
  return dir;
}

test('computeMetadataHash is stable regardless of object key order', () => {
  const a = { name: 'x', scripts: { test: 't', build: 'b' } };
  const b = { scripts: { build: 'b', test: 't' }, name: 'x' };
  assert.equal(computeMetadataHash(a), computeMetadataHash(b));
});

test('computeMetadataHash changes when project facts change', () => {
  const a = { name: 'x', scripts: { test: 'npm run test' } };
  const b = { name: 'x', scripts: { test: 'npm run test -- --coverage' } };
  assert.notEqual(computeMetadataHash(a), computeMetadataHash(b));
});

test('buildMarker/extractMarkerHash round-trip', () => {
  const marker = buildMarker('abc123');
  assert.equal(extractMarkerHash(`# AGENTS.md\n\ncontent\n\n${marker}\n`), 'abc123');
});

test('extractMarkerHash returns null when no marker is present', () => {
  assert.equal(extractMarkerHash('# AGENTS.md\n\nno marker here\n'), null);
});

test('checkUpToDate fails when AGENTS.md is missing', async () => {
  const dir = await makeTmpDir();
  const result = await checkUpToDate(dir, 'somehash');
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /not found/);
});

test('checkUpToDate fails when there is no marker', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), '# AGENTS.md\n\nHand-written, no marker.\n', 'utf8');
  const result = await checkUpToDate(dir, 'somehash');
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /no agents-md-generator marker/);
});

test('checkUpToDate fails when the marker hash does not match', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), `# AGENTS.md\n\n${buildMarker('aaaa1111')}\n`, 'utf8');
  const result = await checkUpToDate(dir, 'bbbb2222');
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /out of date/);
});

test('checkUpToDate passes when the marker hash matches, even with manual edits', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(
    path.join(dir, 'AGENTS.md'),
    `# AGENTS.md\n\nSome hand-written notes the maintainer added.\n\n${buildMarker('cafe1234')}\n`,
    'utf8',
  );
  const result = await checkUpToDate(dir, 'cafe1234');
  assert.equal(result.upToDate, true);
});

test('CLI --check: passes after generation, survives manual edits, fails on real drift', async () => {
  const dir = await makeTmpProjectCopy();

  // Generate AGENTS.md for the first time.
  execFileSync(process.execPath, [cliPath, dir], { stdio: 'pipe' });

  // Freshly generated content should be reported as up to date.
  execFileSync(process.execPath, [cliPath, dir, '--check'], { stdio: 'pipe' });

  // Hand-editing the file (adding notes) should NOT trigger a failure.
  const agentsPath = path.join(dir, 'AGENTS.md');
  const original = await fs.readFile(agentsPath, 'utf8');
  await fs.writeFile(agentsPath, `${original}\nExtra maintainer notes go here.\n`, 'utf8');
  execFileSync(process.execPath, [cliPath, dir, '--check'], { stdio: 'pipe' });

  // A real change to detected project facts SHOULD trigger a failure.
  // (Note: metadata stores the *wrapper* command, e.g. "npm run lint", not
  // the underlying script body, so we change something the scanner reads
  // directly — the package description.)
  const pkgPath = path.join(dir, 'package.json');
  const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'));
  pkg.description = 'A completely different description than before.';
  await fs.writeFile(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

  assert.throws(() => {
    execFileSync(process.execPath, [cliPath, dir, '--check'], { stdio: 'pipe' });
  });
});
