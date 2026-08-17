#!/usr/bin/env node
import { Command } from 'commander';
import fs from 'node:fs/promises';
import path from 'node:path';
import { scanProject } from '../src/scanner.js';
import { buildTemplate } from '../src/template.js';
import { enhanceWithAI } from '../src/ai.js';
import { writeOutput } from '../src/writer.js';
import { computeMetadataHash, buildMarker, buildSnapshotMarker } from '../src/hash.js';
import { checkUpToDate } from '../src/check.js';

const program = new Command();

program
  .name('agentsmd')
  .description('Scan a repository and generate an AGENTS.md file describing it for AI coding agents.')
  .version('0.2.0')
  .argument('[path]', 'Path to the project root', '.')
  .option('-f, --force', 'Overwrite an existing AGENTS.md')
  .option('--dry-run', 'Print the generated content instead of writing a file')
  .option('--ai', 'Polish the output using the OpenAI API (requires OPENAI_API_KEY)')
  .option('--model <model>', 'OpenAI model to use with --ai', 'gpt-4o-mini')
  .option(
    '--check',
    'Check that AGENTS.md is up to date instead of writing (useful in CI); exits non-zero if it is missing or stale',
  )
  .action(async (targetPath, options) => {
    const root = path.resolve(process.cwd(), targetPath);

    try {
      const stats = await fs.stat(root).catch(() => null);
      if (!stats || !stats.isDirectory()) {
        console.error(`[agentsmd] "${root}" is not a directory or does not exist.`);
        process.exitCode = 1;
        return;
      }

      const metadata = await scanProject(root);

      if (options.check) {
        const result = await checkUpToDate(root, metadata);
        if (!result.upToDate) {
          console.error(`[agentsmd] ${result.reason}`);
          if (result.diff.length) {
            console.error('');
            console.error('Detected changes:');
            for (const line of result.diff) {
              console.error(line);
            }
          }
          console.error('');
          console.error('Run `agentsmd --force` to regenerate it.');
          process.exitCode = 1;
          return;
        }
        console.log(`AGENTS.md is up to date at ${path.join(root, 'AGENTS.md')}`);
        return;
      }

      let content = buildTemplate(metadata);

      if (options.ai) {
        try {
          content = await enhanceWithAI(content, metadata, options.model);
        } catch (err) {
          console.warn(`[agentsmd] AI enhancement skipped: ${err.message}`);
        }
      }

      const hash = computeMetadataHash(metadata);
      const finalContent = `${content.trimEnd()}\n\n${buildMarker(hash)}\n${buildSnapshotMarker(metadata)}\n`;
      await writeOutput(root, finalContent, options);
    } catch (err) {
      console.error(`[agentsmd] Failed to generate AGENTS.md: ${err.message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync();
