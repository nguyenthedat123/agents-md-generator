# Contributing

Thanks for considering a contribution to `agents-md-generator`!

## Getting started

```bash
npm install
npm test
```

## Adding a new ecosystem detector

Detectors live in `src/detectors/`. Each one:

1. Receives the absolute project root path.
2. Returns `null` if it doesn't recognize the project, or a metadata object
   shaped like the ones returned by the existing detectors (see
   `src/detectors/node.js` for reference: `ecosystem`, `name`, `description`,
   `languages`, `packageManager`, `installCommand`, `scripts`, `frameworks`,
   `license`).
3. Gets registered in the `detectors` array in `src/scanner.js`.

Please add a small fixture project under `examples/` and a test in `test/`
that exercises the new detector through `scanProject()`.

## Pull requests

- Keep changes focused; add or update tests for any behavior change.
- Run `npm test` before opening a PR — CI runs the same suite on Node 18,
  20, and 22.
- This project intentionally keeps a single runtime dependency
  (`commander`). Please open a discussion before adding another one.
