import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanProject } from '../src/scanner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodeFixture = path.join(__dirname, '..', 'examples', 'sample-node-project');
const pythonFixture = path.join(__dirname, '..', 'examples', 'sample-python-project');

test('detects a Node project via package.json', async () => {
  const metadata = await scanProject(nodeFixture);

  assert.equal(metadata.ecosystem, 'node');
  assert.equal(metadata.name, 'sample-node-project');
  assert.match(metadata.description, /Express API/);
  assert.equal(metadata.packageManager, 'npm');
  assert.equal(metadata.scripts.test, 'npm run test');
  assert.equal(metadata.scripts.build, 'npm run build');
  assert.equal(metadata.scripts.lint, 'npm run lint');
  assert.ok(metadata.frameworks.includes('Express'));
  assert.ok(metadata.frameworks.includes('ESLint'));
  assert.equal(metadata.license, 'MIT');
  assert.ok(metadata.ciWorkflows.includes('ci.yml'));
  assert.ok(metadata.directories.some((d) => d.name === 'src'));
  assert.ok(metadata.directories.some((d) => d.name === 'test'));
});

test('detects a Python (poetry) project via pyproject.toml', async () => {
  const metadata = await scanProject(pythonFixture);

  assert.equal(metadata.ecosystem, 'python');
  assert.equal(metadata.name, 'sample-python-project');
  assert.match(metadata.description, /FastAPI service/);
  assert.equal(metadata.packageManager, 'poetry');
  assert.equal(metadata.installCommand, 'poetry install');
  assert.equal(metadata.scripts.test, 'pytest');
  assert.ok(metadata.scripts.lint.includes('ruff check .'));
  assert.ok(metadata.frameworks.includes('FastAPI'));
  assert.equal(metadata.license, 'MIT');
});

test('falls back gracefully for an unrecognized project', async () => {
  const metadata = await scanProject(path.join(__dirname));

  assert.equal(metadata.ecosystem, 'unknown');
  assert.equal(metadata.name, 'test');
});
