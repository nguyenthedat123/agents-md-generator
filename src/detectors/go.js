import fs from 'node:fs/promises';
import path from 'node:path';

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

/**
 * Detects a Go project via go.mod.
 * @param {string} root
 */
export async function detectGo(root) {
  const goMod = await readText(path.join(root, 'go.mod'));
  if (!goMod) return null;

  const moduleMatch = goMod.match(/^module\s+(.+)$/m);

  return {
    ecosystem: 'go',
    name: moduleMatch ? moduleMatch[1].trim() : null,
    description: null,
    languages: ['Go'],
    packageManager: 'go modules',
    installCommand: 'go mod download',
    scripts: {
      build: 'go build ./...',
      test: 'go test ./...',
      lint: 'go vet ./...',
      dev: null,
    },
    frameworks: [],
    license: null,
  };
}
