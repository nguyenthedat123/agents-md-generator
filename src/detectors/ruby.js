import fs from 'node:fs/promises';
import path from 'node:path';

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

async function findGemspec(root) {
  let entries;
  try {
    entries = await fs.readdir(root);
  } catch {
    return null;
  }
  const gemspecName = entries.find((f) => f.endsWith('.gemspec'));
  if (!gemspecName) return null;
  return readText(path.join(root, gemspecName));
}

function extractGemspecField(text, field) {
  const match = text.match(new RegExp(`${field}\\s*=\\s*["']([^"']+)["']`));
  return match ? match[1] : null;
}

const FRAMEWORK_GEMS = {
  rails: 'Ruby on Rails',
  sinatra: 'Sinatra',
  rspec: 'RSpec',
  'rspec-rails': 'RSpec',
  minitest: 'Minitest',
  rubocop: 'RuboCop',
};

/**
 * Detects a Ruby project via a Gemfile, optionally reading a sibling
 * .gemspec for name/description/license.
 * @param {string} root
 */
export async function detectRuby(root) {
  const gemfile = await readText(path.join(root, 'Gemfile'));
  if (!gemfile) return null;

  const gemspec = await findGemspec(root);

  const frameworks = Object.entries(FRAMEWORK_GEMS)
    .filter(([gem]) => new RegExp(`gem\\s+["']${gem}["']`, 'i').test(gemfile))
    .map(([, label]) => label);

  const hasRspec = /gem\s+["']rspec/i.test(gemfile);
  const hasMinitest = /gem\s+["']minitest/i.test(gemfile);
  const hasRubocop = /gem\s+["']rubocop/i.test(gemfile);

  return {
    ecosystem: 'ruby',
    name: gemspec ? extractGemspecField(gemspec, 'name') : null,
    description: gemspec
      ? extractGemspecField(gemspec, 'summary') ?? extractGemspecField(gemspec, 'description')
      : null,
    languages: ['Ruby'],
    packageManager: 'bundler',
    installCommand: 'bundle install',
    scripts: {
      build: null,
      test: hasRspec ? 'bundle exec rspec' : hasMinitest ? 'bundle exec rake test' : null,
      lint: hasRubocop ? 'bundle exec rubocop' : null,
      dev: null,
    },
    frameworks: [...new Set(frameworks)],
    license: gemspec ? extractGemspecField(gemspec, 'license') : null,
  };
}
