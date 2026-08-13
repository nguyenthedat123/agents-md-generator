/**
 * Fallback detector used when no known ecosystem manifest is found.
 * @param {string} _root
 */
export async function detectGeneric(_root) {
  return {
    ecosystem: 'unknown',
    name: null,
    description: null,
    languages: [],
    packageManager: null,
    installCommand: null,
    scripts: { build: null, test: null, lint: null, dev: null },
    frameworks: [],
    license: null,
  };
}
