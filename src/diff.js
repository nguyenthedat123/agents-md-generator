import { canonicalize } from './hash.js';

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringifyScalar(value) {
  if (value === null || value === undefined) return '(none)';
  if (Array.isArray(value)) {
    if (value.length === 0) return '(none)';
    if (value.every((v) => typeof v === 'string')) return value.join(', ');
    return JSON.stringify(value);
  }
  if (isPlainObject(value)) return JSON.stringify(value);
  return String(value);
}

function deepEqual(a, b) {
  return JSON.stringify(canonicalize(a)) === JSON.stringify(canonicalize(b));
}

function diffScripts(before, after) {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  const lines = [];
  for (const key of [...keys].sort()) {
    const b = before?.[key] ?? null;
    const a = after?.[key] ?? null;
    if (b !== a) {
      lines.push(`  - scripts.${key}: ${stringifyScalar(b)} -> ${stringifyScalar(a)}`);
    }
  }
  return lines;
}

function summarizeWorkspace(workspace) {
  if (!workspace) return '(none)';
  const names = (workspace.packages ?? []).map((p) => p.name).join(', ') || '(no packages)';
  return `${workspace.tool} — ${names}`;
}

function diffWorkspace(before, after) {
  return [`  - workspace: ${summarizeWorkspace(before)} -> ${summarizeWorkspace(after)}`];
}

function diffDirectories(before, after) {
  const beforeNames = (before ?? []).map((d) => d.name).join(', ') || '(none)';
  const afterNames = (after ?? []).map((d) => d.name).join(', ') || '(none)';
  return [`  - directories: ${beforeNames} -> ${afterNames}`];
}

const FIELD_LABELS = {
  name: 'name',
  description: 'description',
  ecosystem: 'ecosystem',
  packageManager: 'package manager',
  installCommand: 'install command',
  license: 'license',
  languages: 'language(s)',
  frameworks: 'frameworks',
  ciWorkflows: 'CI workflows',
};

// Internal/uninteresting fields that don't warrant their own diff line.
const IGNORED_FIELDS = new Set(['hasGit']);

/**
 * Produces a human-readable list of what changed between two scanned
 * metadata snapshots. Used by `--check` to explain *why* AGENTS.md is out
 * of date, not just that it is.
 * @param {object} oldMetadata Metadata embedded in the existing AGENTS.md.
 * @param {object} newMetadata Freshly scanned metadata.
 */
export function diffMetadata(oldMetadata, newMetadata) {
  const lines = [];
  const allKeys = new Set([...Object.keys(oldMetadata ?? {}), ...Object.keys(newMetadata ?? {})]);

  for (const key of [...allKeys].sort()) {
    if (IGNORED_FIELDS.has(key)) continue;

    const before = oldMetadata?.[key];
    const after = newMetadata?.[key];
    if (deepEqual(before, after)) continue;

    if (key === 'scripts') {
      lines.push(...diffScripts(before, after));
    } else if (key === 'workspace') {
      lines.push(...diffWorkspace(before, after));
    } else if (key === 'directories') {
      lines.push(...diffDirectories(before, after));
    } else {
      const label = FIELD_LABELS[key] ?? key;
      lines.push(`  - ${label}: ${stringifyScalar(before)} -> ${stringifyScalar(after)}`);
    }
  }

  return lines;
}
