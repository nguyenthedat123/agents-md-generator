import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTemplate } from '../src/template.js';

function baseMetadata(overrides = {}) {
  return {
    name: 'demo-project',
    description: 'A demo project used for testing.',
    ecosystem: 'node',
    languages: ['JavaScript'],
    packageManager: 'npm',
    installCommand: 'npm install',
    scripts: { build: 'npm run build', test: 'npm run test', lint: 'npm run lint', dev: null },
    frameworks: ['Express'],
    license: 'MIT',
    directories: [{ name: 'src', purpose: 'Application source code' }],
    ciWorkflows: ['ci.yml'],
    ...overrides,
  };
}

test('buildTemplate includes core sections when data is present', () => {
  const content = buildTemplate(baseMetadata());

  assert.match(content, /^# AGENTS\.md/);
  assert.match(content, /## Project Overview/);
  assert.match(content, /A demo project used for testing\./);
  assert.match(content, /## Setup/);
  assert.match(content, /npm install/);
  assert.match(content, /## Common Commands/);
  assert.match(content, /npm run build/);
  assert.match(content, /## Project Structure/);
  assert.match(content, /`src\/` — Application source code/);
  assert.match(content, /## Continuous Integration/);
  assert.match(content, /## Notes for AI Agents/);
});

test('buildTemplate omits optional sections when data is missing', () => {
  const content = buildTemplate(
    baseMetadata({
      installCommand: null,
      scripts: { build: null, test: null, lint: null, dev: null },
      directories: [],
      ciWorkflows: [],
    }),
  );

  assert.doesNotMatch(content, /## Setup/);
  assert.doesNotMatch(content, /## Common Commands/);
  assert.doesNotMatch(content, /## Project Structure/);
  assert.doesNotMatch(content, /## Continuous Integration/);
});

test('buildTemplate falls back to a generic description when none is detected', () => {
  const content = buildTemplate(baseMetadata({ description: null }));
  assert.match(content, /description was not detected automatically/);
});
