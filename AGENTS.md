# AGENTS.md

## Project Overview

Scan a repository and generate an AGENTS.md file describing it for AI coding agents (Codex, Claude, Cursor, etc.).

- **Primary language(s):** JavaScript
- **Ecosystem:** node
- **Package manager:** npm
- **License:** MIT

## Setup
```bash
npm install
```

## Common Commands
| Task | Command |
| --- | --- |
| Test | `npm run test` |
| Run locally | `npm run start` |

## Project Structure
- `.github/` — GitHub configuration and CI workflows
- `bin/` — Executable entry points
- `examples/` — Usage examples
- `src/` — Application source code
- `test/` — Test suite

## Continuous Integration
This project uses GitHub Actions. Workflow files:
- `.github/workflows/ci.yml`
- `.github/workflows/publish.yml`

## Notes for AI Agents
- Run `npm run test` after making changes and before proposing a fix.
- Keep changes minimal and consistent with the existing code style.
- Do not commit generated/build artifacts (see ignored directories such as `node_modules`, `dist`, `build`, `target`).

---
_This file was scaffolded by [agents-md-generator](https://github.com/) — edit freely to add project-specific context._

<!-- agents-md-generator:hash:b738a1cd3c93f1a8 -->
