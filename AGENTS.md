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
<!-- agents-md-generator:snapshot:eyJjaVdvcmtmbG93cyI6WyJjaS55bWwiLCJwdWJsaXNoLnltbCJdLCJkZXNjcmlwdGlvbiI6IlNjYW4gYSByZXBvc2l0b3J5IGFuZCBnZW5lcmF0ZSBhbiBBR0VOVFMubWQgZmlsZSBkZXNjcmliaW5nIGl0IGZvciBBSSBjb2RpbmcgYWdlbnRzIChDb2RleCwgQ2xhdWRlLCBDdXJzb3IsIGV0Yy4pLiIsImRpcmVjdG9yaWVzIjpbeyJuYW1lIjoiLmdpdGh1YiIsInB1cnBvc2UiOiJHaXRIdWIgY29uZmlndXJhdGlvbiBhbmQgQ0kgd29ya2Zsb3dzIn0seyJuYW1lIjoiYmluIiwicHVycG9zZSI6IkV4ZWN1dGFibGUgZW50cnkgcG9pbnRzIn0seyJuYW1lIjoiZXhhbXBsZXMiLCJwdXJwb3NlIjoiVXNhZ2UgZXhhbXBsZXMifSx7Im5hbWUiOiJzcmMiLCJwdXJwb3NlIjoiQXBwbGljYXRpb24gc291cmNlIGNvZGUifSx7Im5hbWUiOiJ0ZXN0IiwicHVycG9zZSI6IlRlc3Qgc3VpdGUifV0sImVjb3N5c3RlbSI6Im5vZGUiLCJmcmFtZXdvcmtzIjpbXSwiaGFzR2l0Ijp0cnVlLCJpbnN0YWxsQ29tbWFuZCI6Im5wbSBpbnN0YWxsIiwibGFuZ3VhZ2VzIjpbIkphdmFTY3JpcHQiXSwibGljZW5zZSI6Ik1JVCIsIm5hbWUiOiJhZ2VudHMtbWQtZ2VuZXJhdG9yIiwicGFja2FnZU1hbmFnZXIiOiJucG0iLCJzY3JpcHRzIjp7ImJ1aWxkIjpudWxsLCJkZXYiOiJucG0gcnVuIHN0YXJ0IiwibGludCI6bnVsbCwidGVzdCI6Im5wbSBydW4gdGVzdCJ9LCJ3b3Jrc3BhY2UiOm51bGx9 -->
