import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanProject } from '../src/scanner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rustFixture = path.join(__dirname, '..', 'examples', 'sample-rust-project');
const goFixture = path.join(__dirname, '..', 'examples', 'sample-go-project');

test('detects a Rust project via Cargo.toml', async () => {
  const metadata = await scanProject(rustFixture);

  assert.equal(metadata.ecosystem, 'rust');
  assert.equal(metadata.name, 'sample-rust-project');
  assert.match(metadata.description, /example CLI/);
  assert.equal(metadata.packageManager, 'cargo');
  assert.equal(metadata.installCommand, 'cargo build');
  assert.equal(metadata.scripts.build, 'cargo build');
  assert.equal(metadata.scripts.test, 'cargo test');
  assert.match(metadata.scripts.lint, /cargo clippy/);
  assert.equal(metadata.license, 'MIT');
  assert.ok(metadata.directories.some((d) => d.name === 'src'));
});

test('detects a Go project via go.mod', async () => {
  const metadata = await scanProject(goFixture);

  assert.equal(metadata.ecosystem, 'go');
  assert.equal(metadata.name, 'github.com/example/sample-go-project');
  assert.equal(metadata.packageManager, 'go modules');
  assert.equal(metadata.installCommand, 'go mod download');
  assert.equal(metadata.scripts.build, 'go build ./...');
  assert.equal(metadata.scripts.test, 'go test ./...');
});
