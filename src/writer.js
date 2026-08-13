import fs from 'node:fs/promises';
import path from 'node:path';

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

/**
 * Writes (or prints) the generated AGENTS.md content.
 * @param {string} root Project root directory.
 * @param {string} content Generated Markdown content.
 * @param {{ force?: boolean, dryRun?: boolean }} options
 */
export async function writeOutput(root, content, options = {}) {
  if (options.dryRun) {
    console.log(content);
    return;
  }

  const outputPath = path.join(root, 'AGENTS.md');
  if ((await pathExists(outputPath)) && !options.force) {
    console.error(`AGENTS.md already exists at ${outputPath}.`);
    console.error('Re-run with --force to overwrite, or --dry-run to preview without writing.');
    process.exitCode = 1;
    return;
  }

  await fs.writeFile(outputPath, content, 'utf8');
  console.log(`AGENTS.md written to ${outputPath}`);
}
