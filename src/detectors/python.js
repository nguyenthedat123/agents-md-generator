import fs from 'node:fs/promises';
import path from 'node:path';

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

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
 * Detects a Python project via pyproject.toml, requirements.txt, setup.py or Pipfile.
 * Uses lightweight regex scanning instead of a full TOML parser, which is
 * good enough for heuristic detection and keeps the tool dependency-free.
 * @param {string} root
 */
export async function detectPython(root) {
  const pyproject = await readText(path.join(root, 'pyproject.toml'));
  const requirements = await readText(path.join(root, 'requirements.txt'));
  const setupPy = await readText(path.join(root, 'setup.py'));
  const pipfile = await readText(path.join(root, 'Pipfile'));

  if (!pyproject && !requirements && !setupPy && !pipfile) return null;

  let packageManager = 'pip';
  let installCommand = 'pip install -r requirements.txt';

  if (pyproject && /\[tool\.poetry\]/.test(pyproject)) {
    packageManager = 'poetry';
    installCommand = 'poetry install';
  } else if (pyproject && /\[tool\.pdm\]/.test(pyproject)) {
    packageManager = 'pdm';
    installCommand = 'pdm install';
  } else if (pipfile) {
    packageManager = 'pipenv';
    installCommand = 'pipenv install';
  } else if (pyproject && !requirements) {
    packageManager = 'pip';
    installCommand = 'pip install -e .';
  }

  const combinedText = [pyproject, requirements, setupPy, pipfile].filter(Boolean).join('\n');

  const frameworkChecks = {
    django: 'Django',
    flask: 'Flask',
    fastapi: 'FastAPI',
  };
  const frameworks = Object.entries(frameworkChecks)
    .filter(([dep]) => new RegExp(`\\b${dep}\\b`, 'i').test(combinedText))
    .map(([, label]) => label);

  const hasPytest =
    /\bpytest\b/i.test(combinedText) ||
    (await pathExists(path.join(root, 'pytest.ini'))) ||
    (await pathExists(path.join(root, 'conftest.py')));
  const hasRuff = /\bruff\b/i.test(combinedText);
  const hasBlack = /\bblack\b/i.test(combinedText);
  const hasFlake8 = /\bflake8\b/i.test(combinedText);
  const hasMypy = /\bmypy\b/i.test(combinedText);

  const lintParts = [];
  if (hasRuff) lintParts.push('ruff check .');
  if (hasBlack) lintParts.push('black --check .');
  if (hasFlake8) lintParts.push('flake8');
  if (hasMypy) lintParts.push('mypy .');

  return {
    ecosystem: 'python',
    name: pyproject ? extractField(pyproject, 'name') : null,
    description: pyproject ? extractField(pyproject, 'description') : null,
    languages: ['Python'],
    packageManager,
    installCommand,
    scripts: {
      build: null,
      test: hasPytest ? 'pytest' : null,
      lint: lintParts.length ? lintParts.join(' && ') : null,
      dev: null,
    },
    frameworks,
    license: pyproject ? extractField(pyproject, 'license') : null,
  };
}
