import fs from 'node:fs/promises';
import path from 'node:path';
import { FRAMEWORK_HINTS } from './constants.js';

const RUST_FRAMEWORK_HINTS = {
  'actix-web': 'Actix Web',
  axum: 'Axum',
  rocket: 'Rocket',
  tokio: 'Tokio',
  clap: 'clap',
  serde: 'serde',
};

const NODE_SCRIPT_KEYS = ['build', 'test', 'lint', 'dev', 'start'];

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

async function readJSON(target) {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8'));
  } catch {
    return null;
  }
}

function extractTomlField(text, field) {
  const match = text.match(new RegExp(`${field}\\s*=\\s*["']([^"']+)["']`));
  return match ? match[1] : null;
}

/**
 * Resolves a single workspace glob pattern into concrete relative
 * directory paths. Only simple `<dir>/*` patterns (the overwhelming
 * majority of real-world workspace configs) are supported; anything more
 * exotic (`**`, negations, exact-file globs) is skipped rather than
 * guessed at.
 */
async function expandGlob(root, pattern) {
  if (!pattern || pattern.startsWith('!')) return [];
  const normalized = pattern.replace(/\/$/, '');

  if (!normalized.includes('*')) {
    return (await pathExists(path.join(root, normalized))) ? [normalized] : [];
  }

  const starIndex = normalized.indexOf('*');
  const baseDir = normalized.slice(0, starIndex).replace(/\/$/, '');
  const rest = normalized.slice(starIndex);
  if (rest !== '*') return [];

  let entries;
  try {
    entries = await fs.readdir(path.join(root, baseDir), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.filter((e) => e.isDirectory()).map((e) => (baseDir ? `${baseDir}/${e.name}` : e.name));
}

async function expandGlobs(root, patterns) {
  const results = new Set();
  for (const pattern of patterns) {
    for (const resolved of await expandGlob(root, pattern)) {
      results.add(resolved);
    }
  }
  return [...results].sort();
}

/** Minimal parser for a top-level YAML list, e.g. pnpm-workspace.yaml's `packages:`. */
function parseYamlList(yaml, key) {
  const items = [];
  let inList = false;
  for (const rawLine of yaml.split('\n')) {
    const line = rawLine.trim();
    if (new RegExp(`^${key}\\s*:`).test(line)) {
      inList = true;
      continue;
    }
    if (!inList) continue;
    if (line === '') continue;
    const itemMatch = line.match(/^-\s*['"]?([^'"\s#]+)['"]?/);
    if (itemMatch) {
      items.push(itemMatch[1]);
      continue;
    }
    break;
  }
  return items;
}

async function getNodeWorkspacePatterns(root) {
  const pnpmWorkspace = await readText(path.join(root, 'pnpm-workspace.yaml'));
  if (pnpmWorkspace) {
    const patterns = parseYamlList(pnpmWorkspace, 'packages');
    if (patterns.length) return { tool: 'pnpm-workspaces', patterns };
  }

  const pkg = await readJSON(path.join(root, 'package.json'));
  if (pkg?.workspaces) {
    const patterns = Array.isArray(pkg.workspaces) ? pkg.workspaces : (pkg.workspaces.packages ?? []);
    if (patterns.length) {
      const isYarn = await pathExists(path.join(root, 'yarn.lock'));
      return { tool: isYarn ? 'yarn-workspaces' : 'npm-workspaces', patterns };
    }
  }

  return null;
}

/**
 * Reads a Node workspace member's own package.json for a richer summary:
 * which detected frameworks/tools it uses, and which of the common script
 * names (build/test/lint/dev/start) it defines.
 */
async function readPackageInfo(root, relPath) {
  const pkg = await readJSON(path.join(root, relPath, 'package.json'));
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const frameworks = [
    ...new Set(
      Object.keys(deps)
        .filter((dep) => FRAMEWORK_HINTS[dep])
        .map((dep) => FRAMEWORK_HINTS[dep]),
    ),
  ];
  const scripts = Object.keys(pkg?.scripts ?? {}).filter((name) => NODE_SCRIPT_KEYS.includes(name));

  return {
    path: relPath,
    name: pkg?.name ?? relPath,
    description: pkg?.description ?? null,
    frameworks,
    scripts,
  };
}

async function getCargoWorkspaceMembers(root) {
  const cargoToml = await readText(path.join(root, 'Cargo.toml'));
  if (!cargoToml || !/\[workspace\]/.test(cargoToml)) return null;

  const membersMatch = cargoToml.match(/members\s*=\s*\[([\s\S]*?)\]/);
  if (!membersMatch) return null;

  const patterns = [...membersMatch[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
  return patterns.length ? patterns : null;
}

function detectRustFrameworks(text) {
  return Object.entries(RUST_FRAMEWORK_HINTS)
    .filter(([dep]) => new RegExp(`^${dep}\\s*=`, 'm').test(text))
    .map(([, label]) => label);
}

async function detectCrateKind(root, relPath) {
  const hasMain = await pathExists(path.join(root, relPath, 'src', 'main.rs'));
  const hasLib = await pathExists(path.join(root, relPath, 'src', 'lib.rs'));
  if (hasMain && hasLib) return 'binary + library';
  if (hasMain) return 'binary';
  if (hasLib) return 'library';
  return null;
}

/**
 * Reads a Cargo workspace member's own Cargo.toml for a richer summary:
 * detected framework/runtime dependencies, and whether it's a binary,
 * library, or both (based on the presence of src/main.rs and src/lib.rs).
 */
async function readCrateInfo(root, relPath) {
  const cargoToml = await readText(path.join(root, relPath, 'Cargo.toml'));
  const kind = await detectCrateKind(root, relPath);

  return {
    path: relPath,
    name: (cargoToml && extractTomlField(cargoToml, 'name')) ?? relPath,
    description: cargoToml ? extractTomlField(cargoToml, 'description') : null,
    frameworks: cargoToml ? detectRustFrameworks(cargoToml) : [],
    kind,
  };
}

/**
 * Detects npm/Yarn/pnpm workspaces or a Cargo workspace declared at the
 * project root, and resolves the member packages/crates they reference.
 * Returns `null` when the project isn't a recognized monorepo.
 * @param {string} root
 */
export async function detectWorkspaces(root) {
  const nodeWorkspace = await getNodeWorkspacePatterns(root);
  if (nodeWorkspace) {
    const resolvedPaths = await expandGlobs(root, nodeWorkspace.patterns);
    const packages = await Promise.all(resolvedPaths.map((p) => readPackageInfo(root, p)));
    return { tool: nodeWorkspace.tool, packages };
  }

  const cargoPatterns = await getCargoWorkspaceMembers(root);
  if (cargoPatterns) {
    const resolvedPaths = await expandGlobs(root, cargoPatterns);
    const packages = await Promise.all(resolvedPaths.map((p) => readCrateInfo(root, p)));
    return { tool: 'cargo-workspace', packages };
  }

  return null;
}
