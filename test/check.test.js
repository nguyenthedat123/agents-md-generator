import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { computeMetadataHash, buildMarker, buildSnapshotMarker, extractMarkerHash, extractSnapshot } from '../src/hash.js';
import { checkUpToDate } from '../src/check.js';
import { diffMetadata } from '../src/diff.js';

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

function baseMetadata(overrides = {}) {
  return {
    name: 'demo-project',
    description: 'A demo project.',
    ecosystem: 'node',
    languages: ['JavaScript'],
    packageManager: 'npm',
    installCommand: 'npm install',
    scripts: { build: null, test: 'npm run test', lint: null, dev: null },
    frameworks: [],
    license: 'MIT',
    directories: [],
    ciWorkflows: [],
    workspace: null,
    hasGit: false,
    ...overrides,
  };
}

async function writeGeneratedAgentsMd(dir, metadata) {
  const hash = computeMetadataHash(metadata);
  const content = `# AGENTS.md\n\nGenerated content.\n\n${buildMarker(hash)}\n${buildSnapshotMarker(metadata)}\n`;
  await fs.writeFile(path.join(dir, 'AGENTS.md'), content, 'utf8');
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

test('buildSnapshotMarker/extractSnapshot round-trip', () => {
  const metadata = baseMetadata();
  const marker = buildSnapshotMarker(metadata);
  const decoded = extractSnapshot(`# AGENTS.md\n\ncontent\n\n${marker}\n`);
  assert.deepEqual(decoded, metadata);
});

test('extractSnapshot returns null when no snapshot marker is present', () => {
  assert.equal(extractSnapshot('# AGENTS.md\n\nno snapshot here\n'), null);
});

test('checkUpToDate fails when AGENTS.md is missing', async () => {
  const dir = await makeTmpDir();
  const result = await checkUpToDate(dir, baseMetadata());
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /not found/);
  assert.deepEqual(result.diff, []);
});

test('checkUpToDate fails when there is no marker', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), '# AGENTS.md\n\nHand-written, no marker.\n', 'utf8');
  const result = await checkUpToDate(dir, baseMetadata());
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /no agents-md-generator marker/);
});

test('checkUpToDate fails without a diff when only an old-style hash marker is present', async () => {
  const dir = await makeTmpDir();
  await fs.writeFile(path.join(dir, 'AGENTS.md'), `# AGENTS.md\n\n${buildMarker('aaaa1111')}\n`, 'utf8');
  const result = await checkUpToDate(dir, baseMetadata());
  assert.equal(result.upToDate, false);
  assert.match(result.reason, /out of date/);
  assert.deepEqual(result.diff, []);
});

test('checkUpToDate passes when the marker hash matches, even with manual edits', async () => {
  const dir = await makeTmpDir();
  const metadata = baseMetadata();
  const hash = computeMetadataHash(metadata);
  await fs.writeFile(
    path.join(dir, 'AGENTS.md'),
    `# AGENTS.md\n\nSome hand-written notes the maintainer added.\n\n${buildMarker(hash)}\n${buildSnapshotMarker(metadata)}\n`,
    'utf8',
  );
  const result = await checkUpToDate(dir, metadata);
  assert.equal(result.upToDate, true);
});

test('checkUpToDate includes a field-level diff when a snapshot is present and facts changed', async () => {
  const dir = await makeTmpDir();
  const oldMetadata = baseMetadata({ description: 'Old description.' });
  await writeGeneratedAgentsMd(dir, oldMetadata);

  const newMetadata = baseMetadata({
    description: 'New description.',
    scripts: { build: null, test: 'npm run test', lint: 'npm run lint', dev: null },
  });
  const result = await checkUpToDate(dir, newMetadata);

  assert.equal(result.upToDate, false);
  assert.ok(result.diff.some((line) => line.includes('description') && line.includes('Old description.') && line.includes('New description.')));
  assert.ok(result.diff.some((line) => line.includes('scripts.lint') && line.includes('npm run lint')));
});

test('diffMetadata summarizes workspace and directory changes readably', () => {
  const before = { directories: [{ name: 'src' }], workspace: null };
  const after = {
    directories: [{ name: 'src' }, { name: 'packages' }],
    workspace: { tool: 'npm-workspaces', packages: [{ name: '@sample/api' }] },
  };

  const diff = diffMetadata(before, after);
  assert.ok(diff.some((line) => line.includes('directories: src -> src, packages')));
  assert.ok(diff.some((line) => line.includes('workspace: (none) -> npm-workspaces')));
});

test('CLI --check: passes after generation, survives manual edits, fails with a diff on real drift', async () => {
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

  // A real change to detected project facts SHOULD trigger a failure, with
  // a diff explaining what changed.
  const pkgPath = path.join(dir, 'package.json');
  const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf8'));
  pkg.description = 'A completely different description than before.';
  await fs.writeFile(pkgPath, JSON.stringify(pkg, null, 2), 'utf8');

  let error;
  try {
    execFileSync(process.execPath, [cliPath, dir, '--check'], { stdio: 'pipe' });
  } catch (err) {
    error = err;
  }

  assert.ok(error, 'expected --check to fail after a real project fact changed');
  const stderr = error.stderr.toString();
  assert.match(stderr, /out of date/);
  assert.match(stderr, /Detected changes:/);
  assert.match(stderr, /description:/);
  assert.match(stderr, /A completely different description than before\./);
});
