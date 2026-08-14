import fs from 'node:fs/promises';
import path from 'node:path';

async function readJSON(target) {
  try {
    return JSON.parse(await fs.readFile(target, 'utf8'));
  } catch {
    return null;
  }
}

const FRAMEWORK_HINTS = {
  'laravel/framework': 'Laravel',
  'symfony/framework-bundle': 'Symfony',
  'symfony/symfony': 'Symfony',
  'slim/slim': 'Slim',
  'cakephp/cakephp': 'CakePHP',
};

/**
 * Detects a PHP project via composer.json.
 * @param {string} root
 */
export async function detectPHP(root) {
  const composer = await readJSON(path.join(root, 'composer.json'));
  if (!composer) return null;

  const deps = { ...composer.require, ...composer['require-dev'] };
  const frameworks = Object.entries(FRAMEWORK_HINTS)
    .filter(([dep]) => deps[dep])
    .map(([, label]) => label);

  const hasPhpUnit = Boolean(deps['phpunit/phpunit']);
  const hasPhpCsFixer = Boolean(deps['friendsofphp/php-cs-fixer']);
  const hasPhpCs = Boolean(deps['squizlabs/php_codesniffer']);

  const composerScripts = composer.scripts ?? {};

  return {
    ecosystem: 'php',
    name: composer.name ?? null,
    description: composer.description ?? null,
    languages: ['PHP'],
    packageManager: 'composer',
    installCommand: 'composer install',
    scripts: {
      build: null,
      test: composerScripts.test ? 'composer test' : hasPhpUnit ? 'vendor/bin/phpunit' : null,
      lint: composerScripts.lint
        ? 'composer lint'
        : hasPhpCsFixer
          ? 'vendor/bin/php-cs-fixer fix --dry-run'
          : hasPhpCs
            ? 'vendor/bin/phpcs'
            : null,
      dev: null,
    },
    frameworks,
    license: composer.license ?? null,
  };
}
