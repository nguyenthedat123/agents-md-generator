import fs from 'node:fs/promises';
import path from 'node:path';
import { extractMarkerHash } from './hash.js';

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

/**
 * Checks whether an existing AGENTS.md is still in sync with the current
 * project facts, by comparing the embedded generator marker hash against a
 * freshly computed one. Manual edits to the rest of the file don't affect
 * the result, so maintainers can safely customize the generated content
 * without `--check` treating that as drift.
 * @param {string} root Project root directory.
 * @param {string} expectedHash Hash computed from the current scan.
 */
export async function checkUpToDate(root, expectedHash) {
  const outputPath = path.join(root, 'AGENTS.md');
  const existing = await readText(outputPath);

  if (existing === null) {
    return { upToDate: false, reason: `AGENTS.md not found at ${outputPath}.` };
  }

  const existingHash = extractMarkerHash(existing);
  if (!existingHash) {
    return {
      upToDate: false,
      reason: `AGENTS.md at ${outputPath} has no agents-md-generator marker (it was created manually or with an older version of this tool).`,
    };
  }

  if (existingHash !== expectedHash) {
    return {
      upToDate: false,
      reason: `AGENTS.md at ${outputPath} is out of date with the current project.`,
    };
  }

  return { upToDate: true };
}
