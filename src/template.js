const COMMAND_LABELS = {
  build: 'Build',
  test: 'Test',
  lint: 'Lint',
  dev: 'Run locally',
};

const WORKSPACE_TOOL_LABELS = {
  'npm-workspaces': 'npm workspaces',
  'yarn-workspaces': 'Yarn workspaces',
  'pnpm-workspaces': 'pnpm workspaces',
  'cargo-workspace': 'a Cargo workspace',
};

function formatCommandsTable(scripts) {
  const rows = [];
  for (const [key, label] of Object.entries(COMMAND_LABELS)) {
    if (scripts[key]) rows.push(`| ${label} | \`${scripts[key]}\` |`);
  }
  if (rows.length === 0) return null;
  return ['| Task | Command |', '| --- | --- |', ...rows].join('\n');
}

function formatDirectories(directories) {
  if (!directories.length) return null;
  return directories
    .map((dir) => `- \`${dir.name}/\`${dir.purpose ? ` — ${dir.purpose}` : ''}`)
    .join('\n');
}

function formatPackageDetails(pkg) {
  const parts = [];
  if (pkg.kind) parts.push(pkg.kind);
  if (pkg.frameworks?.length) parts.push(pkg.frameworks.join(', '));
  if (pkg.scripts?.length) parts.push(`scripts: ${pkg.scripts.join(', ')}`);
  return parts.length ? parts.join(' · ') : '—';
}

function formatWorkspace(workspace) {
  if (!workspace || !workspace.packages.length) return null;
  const label = WORKSPACE_TOOL_LABELS[workspace.tool] ?? workspace.tool;
  const count = workspace.packages.length;
  const rows = workspace.packages.map(
    (pkg) =>
      `| \`${pkg.name}\` | \`${pkg.path}/\` | ${pkg.description ?? '—'} | ${formatPackageDetails(pkg)} |`,
  );
  return [
    `This is a monorepo managed with **${label}** (${count} package${count === 1 ? '' : 's'}):`,
    '',
    '| Package | Path | Description | Details |',
    '| --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/**
 * Builds a deterministic AGENTS.md Markdown document from scanned metadata.
 * @param {Awaited<ReturnType<import('./scanner.js').scanProject>>} metadata
 */
export function buildTemplate(metadata) {
  const {
    name,
    description,
    ecosystem,
    languages,
    packageManager,
    installCommand,
    scripts,
    frameworks,
    license,
    directories,
    ciWorkflows,
    workspace,
  } = metadata;

  const sections = [];

  sections.push('# AGENTS.md');

  sections.push(
    [
      '## Project Overview',
      description ??
        `${name} is a project${ecosystem !== 'unknown' ? ` in the ${ecosystem} ecosystem` : ''}. ` +
          'A description was not detected automatically — consider adding one to your package metadata or README.md, then re-run this tool.',
    ].join('\n\n'),
  );

  const overviewFacts = [];
  if (languages.length) overviewFacts.push(`- **Primary language(s):** ${languages.join(', ')}`);
  if (ecosystem !== 'unknown') overviewFacts.push(`- **Ecosystem:** ${ecosystem}`);
  if (packageManager) overviewFacts.push(`- **Package manager:** ${packageManager}`);
  if (frameworks.length) overviewFacts.push(`- **Frameworks/libraries:** ${frameworks.join(', ')}`);
  if (license) overviewFacts.push(`- **License:** ${license}`);
  if (overviewFacts.length) sections.push(overviewFacts.join('\n'));

  const workspaceSection = formatWorkspace(workspace);
  if (workspaceSection) {
    sections.push(`## Workspace\n${workspaceSection}`);
  }

  if (installCommand) {
    sections.push(`## Setup\n\`\`\`bash\n${installCommand}\n\`\`\``);
  }

  const commandsTable = formatCommandsTable(scripts);
  if (commandsTable) {
    sections.push(`## Common Commands\n${commandsTable}`);
  }

  const dirList = formatDirectories(directories);
  if (dirList) {
    sections.push(`## Project Structure\n${dirList}`);
  }

  if (ciWorkflows.length) {
    sections.push(
      `## Continuous Integration\nThis project uses GitHub Actions. Workflow files:\n${ciWorkflows
        .map((f) => `- \`.github/workflows/${f}\``)
        .join('\n')}`,
    );
  }

  const agentNotes = [];
  if (scripts.test) agentNotes.push(`- Run \`${scripts.test}\` after making changes and before proposing a fix.`);
  if (scripts.lint) agentNotes.push(`- Run \`${scripts.lint}\` to check code style before committing.`);
  if (scripts.build) agentNotes.push(`- Run \`${scripts.build}\` to confirm the project still builds.`);
  agentNotes.push('- Keep changes minimal and consistent with the existing code style.');
  agentNotes.push(
    '- Do not commit generated/build artifacts (see ignored directories such as `node_modules`, `dist`, `build`, `target`).',
  );
  if (workspaceSection) {
    agentNotes.push(
      '- This is a monorepo: scope changes to the relevant package(s) listed above rather than editing across all of them unless the task requires it.',
    );
  }
  sections.push(`## Notes for AI Agents\n${agentNotes.join('\n')}`);

  sections.push(
    '---\n_This file was scaffolded by [agents-md-generator](https://github.com/) — edit freely to add project-specific context._',
  );

  return sections.join('\n\n') + '\n';
}
