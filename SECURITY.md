# Security Policy

## Supported Versions

This project is pre-1.0 and moves quickly. Only the latest published
version on the `main` branch / npm receives security fixes.

## Reporting a Vulnerability

Please **do not open a public issue** for security vulnerabilities.

Instead, report it privately via [GitHub Security Advisories](../../security/advisories/new)
for this repository. Include:

- A description of the vulnerability and its potential impact
- Steps to reproduce it (a minimal repro project is very helpful, since
  this tool works by scanning arbitrary project directories)
- Any suggested fix, if you have one

You should expect an initial response within a few days. Once a fix is
available, it will be released and the advisory will be credited to you
(unless you prefer to remain anonymous).

## Scope notes

`agents-md-generator` reads files from the target project (manifests,
`README.md`, `LICENSE`, CI workflow files) and, with `--ai`, sends the
generated draft and scanned metadata to the OpenAI API. It does not
execute any code from the scanned project. If you find a way for a
malicious project directory to cause unexpected code execution, path
traversal outside the scanned root, or leak the `OPENAI_API_KEY`, that is
considered in scope and worth a report.
