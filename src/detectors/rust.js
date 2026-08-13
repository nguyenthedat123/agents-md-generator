import fs from 'node:fs/promises';
import path from 'node:path';

async function readText(target) {
  try {
    return await fs.readFile(target, 'utf8');
  } catch {
    return null;
  }
}

function extractField(text, field) {
  const match = text.match(new RegExp(`${field}\\s*=\\s*["']([^"']+)["']`));
  return match ? match[1] : null;
}

/**
 * Detects a Rust project via Cargo.toml.
 * @param {string} root
 */
export async function detectRust(root) {
  const cargoToml = await readText(path.join(root, 'Cargo.toml'));
  if (!cargoToml) return null;

  const isWorkspace = /\[workspace\]/.test(cargoToml);

  return {
    ecosystem: 'rust',
    name: extractField(cargoToml, 'name'),
    description: extractField(cargoToml, 'description'),
    languages: ['Rust'],
    packageManager: 'cargo',
    installCommand: 'cargo build',
    scripts: {
      build: 'cargo build',
      test: 'cargo test',
      lint: 'cargo clippy -- -D warnings',
      dev: null,
    },
    frameworks: isWorkspace ? ['Cargo workspace'] : [],
    license: extractField(cargoToml, 'license'),
  };
}
