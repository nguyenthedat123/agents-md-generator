import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectWorkspaces } from '../src/workspace.js';
import { scanProject } from '../src/scanner.js';
import { buildTemplate } from '../src/template.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const npmMonorepo = path.join(__dirname, '..', 'examples', 'sample-monorepo-npm');
const pnpmMonorepo = path.join(__dirname, '..', 'examples', 'sample-monorepo-pnpm');
const cargoWorkspace = path.join(__dirname, '..', 'examples', 'sample-cargo-workspace');
const nonMonorepo = path.join(__dirname, '..', 'examples', 'sample-node-project');

test('detectWorkspaces finds npm workspaces via package.json', async () => {
  const workspace = await detectWorkspaces(npmMonorepo);

  assert.ok(workspace);
  assert.equal(workspace.tool, 'npm-workspaces');
  assert.equal(workspace.packages.length, 2);
  const names = workspace.packages.map((p) => p.name).sort();
  assert.deepEqual(names, ['@sample/api', '@sample/web']);
  const api = workspace.packages.find((p) => p.name === '@sample/api');
  assert.equal(api.path, 'packages/api');
  assert.equal(api.description, 'HTTP API package.');
});

test('detectWorkspaces finds pnpm workspaces via pnpm-workspace.yaml', async () => {
  const workspace = await detectWorkspaces(pnpmMonorepo);

  assert.ok(workspace);
  assert.equal(workspace.tool, 'pnpm-workspaces');
  assert.equal(workspace.packages.length, 2);
  const paths = workspace.packages.map((p) => p.path).sort();
  assert.deepEqual(paths, ['apps/cli', 'packages/core']);
});

test('detectWorkspaces finds a Cargo workspace and resolves member crates', async () => {
  const workspace = await detectWorkspaces(cargoWorkspace);

  assert.ok(workspace);
  assert.equal(workspace.tool, 'cargo-workspace');
  assert.equal(workspace.packages.length, 2);
  const core = workspace.packages.find((p) => p.path === 'crates/core');
  assert.equal(core.name, 'sample-core');
  assert.equal(core.description, 'Core crate for the sample Cargo workspace.');
});

test('detectWorkspaces returns null for a regular (non-monorepo) project', async () => {
  const workspace = await detectWorkspaces(nonMonorepo);
  assert.equal(workspace, null);
});

test('scanProject attaches workspace metadata and buildTemplate renders it', async () => {
  const metadata = await scanProject(npmMonorepo);
  assert.ok(metadata.workspace);
  assert.equal(metadata.workspace.packages.length, 2);

  const content = buildTemplate(metadata);
  assert.match(content, /## Workspace/);
  assert.match(content, /npm workspaces/);
  assert.match(content, /@sample\/api/);
  assert.match(content, /@sample\/web/);
  assert.match(content, /monorepo: scope changes/);
});

test('scanProject.workspace is null for a regular project and buildTemplate omits the section', async () => {
  const metadata = await scanProject(nonMonorepo);
  assert.equal(metadata.workspace, null);

  const content = buildTemplate(metadata);
  assert.doesNotMatch(content, /## Workspace/);
});
