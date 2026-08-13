import fs from 'node:fs/promises';
import path from 'node:path';
import { FRAMEWORK_HINTS } from '../constants.js';

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function readJSON(target) {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Detects a Node.js/JavaScript/TypeScript project via package.json.
 * @param {string} root
 */
export async function detectNode(root) {
  const pkg = await readJSON(path.join(root, 'package.json'));
  if (!pkg) return null;

  let packageManager = 'npm';
  if (await pathExists(path.join(root, 'pnpm-lock.yaml'))) packageManager = 'pnpm';
  else if (await pathExists(path.join(root, 'yarn.lock'))) packageManager = 'yarn';
  else if (await pathExists(path.join(root, 'bun.lockb'))) packageManager = 'bun';

  const runPrefix = packageManager === 'npm' ? 'npm run' : packageManager;
  const scripts = pkg.scripts ?? {};
  const runCmd = (name) => (scripts[name] ? `${runPrefix} ${name}` : null);

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const frameworks = [
    ...new Set(
      Object.keys(deps)
        .filter((dep) => FRAMEWORK_HINTS[dep])
        .map((dep) => FRAMEWORK_HINTS[dep]),
    ),
  ];

  const isTypeScript = Boolean(deps.typescript) || (await pathExists(path.join(root, 'tsconfig.json')));

  return {
    ecosystem: 'node',
    name: pkg.name ?? null,
    description: pkg.description ?? null,
    languages: [isTypeScript ? 'TypeScript' : 'JavaScript'],
    packageManager,
    installCommand: packageManager === 'npm' ? 'npm install' : `${packageManager} install`,
    scripts: {
      build: runCmd('build'),
      test: runCmd('test'),
      lint: runCmd('lint'),
      dev: runCmd('dev') ?? runCmd('start'),
    },
    frameworks,
    license: pkg.license ?? null,
  };
}
