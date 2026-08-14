#!/usr/bin/env node
import { Command } from 'commander';
import path from 'node:path';
import { scanProject } from '../src/scanner.js';
import { buildTemplate } from '../src/template.js';
import { enhanceWithAI } from '../src/ai.js';
import { writeOutput } from '../src/writer.js';

const program = new Command();

program
  .name('agentsmd')
  .description('Scan a repository and generate an AGENTS.md file describing it for AI coding agents.')
  .version('0.1.0')
  .argument('[path]', 'Path to the project root', '.')
  .option('-f, --force', 'Overwrite an existing AGENTS.md')
  .option('--dry-run', 'Print the generated content instead of writing a file')
  .option('--ai', 'Polish the output using the OpenAI API (requires OPENAI_API_KEY)')
  .option('--model <model>', 'OpenAI model to use with --ai', 'gpt-4o-mini')
  .action(async (targetPath, options) => {
    const root = path.resolve(process.cwd(), targetPath);

    try {
      const metadata = await scanProject(root);
      let content = buildTemplate(metadata);

      if (options.ai) {
        try {
          content = await enhanceWithAI(content, metadata, options.model);
        } catch (err) {
          console.warn(`[agentsmd] AI enhancement skipped: ${err.message}`);
        }
      }

      await writeOutput(root, content, options);
    } catch (err) {
      console.error(`[agentsmd] Failed to generate AGENTS.md: ${err.message}`);
      process.exitCode = 1;
    }
  });

program.parseAsync();
