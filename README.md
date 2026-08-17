# agents-md-generator

![CI](https://github.com/nguyenthedat123/agents-md-generator/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

Scan a repository and generate an [`AGENTS.md`](https://agents.md) file — a
short, structured brief that gives AI coding agents (Codex, Claude Code,
Cursor, etc.) the context they need: what the project does, how to build/
test/lint it, how it's organized, and rules to follow while working in it.

No API key required. Point it at a repo, get a Markdown file. Optionally
pass `--ai` to have OpenAI polish the wording while keeping every detected
command and path exactly as-is.

## Why

Most repos don't have an `AGENTS.md`, and writing one by hand means digging
through `package.json`/`pyproject.toml`/`Cargo.toml`, `README.md`, CI
workflows, and the directory layout. This tool automates that first pass so
you can review and tweak instead of starting from a blank page.

## Supported ecosystems

| Ecosystem | Detected from |
| --- | --- |
| Node.js / JavaScript / TypeScript | `package.json` (+ lockfiles for package manager, `tsconfig.json`) |
| Python | `pyproject.toml` (Poetry/PDM), `requirements.txt`, `setup.py`, `Pipfile` |
| Rust | `Cargo.toml` |
| Go | `go.mod` |
| Ruby | `Gemfile` (+ a sibling `.gemspec` for name/description/license) |
| PHP | `composer.json` |
| Java / Kotlin | `pom.xml` (Maven) or `build.gradle` / `build.gradle.kts` (Gradle) |

See [`examples/`](./examples) for a fixture project per ecosystem — run
`node bin/cli.js examples/sample-<ecosystem>-project --dry-run` to see the
generated output for each.

Anything else still gets a usable `AGENTS.md` scaffold from `README.md`,
`LICENSE`, directory layout, and CI workflows — just with fewer
auto-detected commands.

### Monorepos / workspaces

If the project root declares **npm/Yarn workspaces** (`package.json`
`"workspaces"`), **pnpm workspaces** (`pnpm-workspace.yaml`), or a **Cargo
workspace** (`Cargo.toml` `[workspace]` with `members = [...]`), the
generated `AGENTS.md` includes a `## Workspace` table listing every
resolved package/crate, with:

- **Path** and **description** (from its own `package.json`/`Cargo.toml`)
- **Detected frameworks/tools** for that specific package (e.g. `Express`,
  `React`, `clap`), not just the monorepo as a whole
- For Node packages: which of `build`/`test`/`lint`/`dev`/`start` scripts
  it defines
- For Cargo crates: whether it's a `binary`, `library`, or both (based on
  `src/main.rs`/`src/lib.rs`)

plus a note telling agents to scope changes to the relevant package. See
[`examples/sample-monorepo-npm`](./examples/sample-monorepo-npm),
[`examples/sample-monorepo-pnpm`](./examples/sample-monorepo-pnpm), and
[`examples/sample-cargo-workspace`](./examples/sample-cargo-workspace).

## Installation

```bash
git clone https://github.com/<you>/agents-md-generator.git
cd agents-md-generator
npm install
npm link   # optional: makes `agentsmd` available globally
```

Requires Node.js 18+.

## Usage

```bash
# Generate AGENTS.md in the current directory
agentsmd

# Target another project
agentsmd ../some-other-repo

# Preview without writing a file
agentsmd --dry-run

# Overwrite an existing AGENTS.md
agentsmd --force

# Polish the wording with OpenAI (requires OPENAI_API_KEY)
OPENAI_API_KEY=sk-... agentsmd --ai

# CI: fail if AGENTS.md is missing or out of date, without writing anything
agentsmd --check
```

Without `npm link`, run it directly with `node bin/cli.js [path] [options]`
from inside this repo, or via `npx` once published to npm.

### Options

| Flag | Description |
| --- | --- |
| `[path]` | Project root to scan (defaults to `.`) |
| `-f, --force` | Overwrite an existing `AGENTS.md` |
| `--dry-run` | Print to stdout instead of writing a file |
| `--ai` | Polish the draft using the OpenAI API |
| `--model <model>` | Model to use with `--ai` (default `gpt-4o-mini`) |
| `--check` | Verify AGENTS.md is up to date instead of writing; exits non-zero if missing/stale (see below) |

## Example

Running `agentsmd --dry-run` against
[`examples/sample-node-project`](./examples/sample-node-project) (a small
Express app with a lint/build/test script and a GitHub Actions workflow)
produces:

```markdown
# AGENTS.md

## Project Overview

A tiny example Express API used to demonstrate agents-md-generator.

- **Primary language(s):** JavaScript
- **Ecosystem:** node
- **Package manager:** npm
- **Frameworks/libraries:** Express, ESLint
- **License:** MIT

## Setup
```bash
npm install
```

## Common Commands
| Task | Command |
| --- | --- |
| Build | `npm run build` |
| Test | `npm run test` |
| Lint | `npm run lint` |
| Run locally | `npm run start` |

## Project Structure
- `.github/` — GitHub configuration and CI workflows
- `src/` — Application source code
- `test/` — Test suite

## Continuous Integration
This project uses GitHub Actions. Workflow files:
- `.github/workflows/ci.yml`

## Notes for AI Agents
- Run `npm run test` after making changes and before proposing a fix.
- Run `npm run lint` to check code style before committing.
- Run `npm run build` to confirm the project still builds.
- Keep changes minimal and consistent with the existing code style.
- Do not commit generated/build artifacts (see ignored directories such as `node_modules`, `dist`, `build`, `target`).

---
_This file was scaffolded by agents-md-generator — edit freely to add project-specific context._

<!-- agents-md-generator:hash:9f2a1c7e4b6d0a13 -->
<!-- agents-md-generator:snapshot:eyJlY29zeXN0ZW0iOiJub2RlIiwuLi59 (truncated) -->
```

Those two trailing HTML comments are invisible when rendered as Markdown
— see ["How `--check` works"](#how---check-works) below for what they're
for.

Try it yourself:

```bash
node bin/cli.js examples/sample-node-project --dry-run
node bin/cli.js examples/sample-python-project --dry-run
```

## How it works

1. **Detect the ecosystem** by looking for `package.json`, `pyproject.toml`/
   `requirements.txt`/`setup.py`/`Pipfile`, `Cargo.toml`, `go.mod`,
   `Gemfile`, `composer.json`, or `pom.xml`/`build.gradle`.
2. **Extract metadata**: name, description, package manager, build/test/
   lint commands, and detected frameworks/tools.
3. **Read the repo shape**: top-level directories (with a best guess at
   their purpose), `README.md` description as a fallback, `LICENSE`, and
   `.github/workflows/*`.
4. **Render Markdown** deterministically from that metadata.
5. **(Optional) Polish with AI**: send the draft + metadata to the OpenAI
   API and ask it to improve the prose without changing any commands or
   paths.
6. **Embed a marker**: a short hash of the scanned metadata is appended as
   an invisible HTML comment, so `--check` can later detect drift.

### How `--check` works

Every generated `AGENTS.md` ends with two invisible markers:

- **A hash marker** (`<!-- agents-md-generator:hash:<hash> -->`) — a short
  hash of every fact detected about the project (name, description,
  commands, frameworks, structure, workspace packages, etc.).
- **A snapshot marker** (`<!-- agents-md-generator:snapshot:<base64> -->`)
  — the full scanned metadata, base64-encoded, used only to explain *what*
  changed if the hash ever stops matching.

Running `agentsmd --check`:

1. Re-scans the project and recomputes the hash.
2. Compares it to the hash embedded in the existing `AGENTS.md`.
3. Exits `0` if they match.
4. If they don't match, decodes the old snapshot (if present) and prints a
   field-by-field diff before exiting non-zero, e.g.:

   ```
   [agentsmd] AGENTS.md at ./AGENTS.md is out of date with the current project.

   Detected changes:
     - description: Old description. -> New description.
     - scripts.lint: (none) -> npm run lint

   Run `agentsmd --force` to regenerate it.
   ```

Because only the hash is compared for the pass/fail decision, you can
freely hand-edit the rest of `AGENTS.md` — add notes, reorder sections,
fix typos — without `--check` treating that as drift. It only fails (and
explains why) when the underlying project facts actually change without
the file being regenerated. Files generated by an older version of this
tool (hash marker only, no snapshot) still work with `--check`, just
without the detailed diff. Use it in CI:

```yaml
- run: npx agents-md-generator --check
```

This repository dogfoods it — see the last step in
[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) and this repo's
own [`AGENTS.md`](./AGENTS.md), generated by the tool itself.

## Development

```bash
npm install
npm test
```

Tests use Node's built-in test runner (`node --test`) against fixture
projects in [`examples/`](./examples) — no extra test framework required.
CI runs the same suite on Node 18, 20, and 22 (see
[`.github/workflows/ci.yml`](./.github/workflows/ci.yml)).

## Releasing

[`.github/workflows/publish.yml`](./.github/workflows/publish.yml) publishes
to npm whenever a `v*` tag is pushed, once a repository secret named
`NPM_TOKEN` (an npm automation token) is configured. It hasn't been
published yet, so for now, install from source (see
[Installation](#installation)).

## Roadmap ideas

- Support additional monorepo tools (Nx, Turborepo, Lerna project graphs)
- Recursive mode: generate a small `AGENTS.md` per workspace package, not
  just a root-level summary table

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for how to add a new ecosystem
detector. Contributions welcome — this project intentionally keeps runtime
dependencies to a minimum (just [`commander`](https://www.npmjs.com/package/commander))
so it stays easy to audit and easy to add a new ecosystem detector.

Please also see the [Code of Conduct](./CODE_OF_CONDUCT.md) and
[Security Policy](./SECURITY.md).

## License

MIT — see [LICENSE](./LICENSE).
