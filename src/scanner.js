import fs from 'node:fs/promises';
import path from 'node:path';
import { detectNode } from './detectors/node.js';
import { detectPython } from './detectors/python.js';
import { detectRust } from './detectors/rust.js';
import { detectGo } from './detectors/go.js';
import { detectRuby } from './detectors/ruby.js';
import { detectPHP } from './detectors/php.js';
import { detectJava } from './detectors/java.js';
import { detectGeneric } from './detectors/generic.js';
import { detectWorkspaces } from './workspace.js';
import { IGNORED_DIRS, DIRECTORY_PURPOSES } from './constants.js';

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

function extractReadmeDescription(readme) {
  if (!readme) return null;
  const paragraphs = [];
  let current = [];
  for (const rawLine of readme.split('\n')) {
    const line = rawLine.trim();
    if (line === '') {
      if (current.length) {
        paragraphs.push(current.join(' '));
        current = [];
      }
      continue;
    }
    if (line.startsWith('#') || line.startsWith('[![') || line.startsWith('<') || line.startsWith('|')) {
      continue;
    }
    current.push(line);
  }
  if (current.length) paragraphs.push(current.join(' '));
  return paragraphs.find((p) => p.length > 20) ?? null;
}

async function findReadme(root) {
  const candidates = ['README.md', 'Readme.md', 'readme.md', 'README.rst', 'README.txt'];
  for (const name of candidates) {
    const text = await readText(path.join(root, name));
    if (text) return text;
  }
  return null;
}

async function findLicense(root) {
  const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING'];
  for (const name of candidates) {
    const text = await readText(path.join(root, name));
    if (!text) continue;
    const head = text.slice(0, 400);
    if (/mit license/i.test(head)) return 'MIT';
    if (/apache license/i.test(head)) return 'Apache-2.0';
    if (/gnu general public license/i.test(head)) return 'GPL';
    if (/bsd/i.test(head)) return 'BSD';
    const firstLine = text.split('\n').find((l) => l.trim().length > 0) ?? '';
    return firstLine.trim().slice(0, 60) || 'See LICENSE file';
  }
  return null;
}

async function listTopLevelDirectories(root) {
  let entries;
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const dirs = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (IGNORED_DIRS.has(entry.name)) continue;
    dirs.push({
      name: entry.name,
      purpose: DIRECTORY_PURPOSES[entry.name] ?? DIRECTORY_PURPOSES[entry.name.toLowerCase()] ?? null,
    });
  }
  return dirs.sort((a, b) => a.name.localeCompare(b.name));
}

async function detectCI(root) {
  const workflowsDir = path.join(root, '.github', 'workflows');
  if (!(await pathExists(workflowsDir))) return [];
  try {
    const entries = await fs.readdir(workflowsDir);
    return entries.filter((f) => f.endsWith('.yml') || f.endsWith('.yaml'));
  } catch {
    return [];
  }
}

/**
 * Scans a project directory and returns metadata used to build AGENTS.md.
 * @param {string} root Absolute path to the project root.
 */
export async function scanProject(root) {
  const detectors = [detectNode, detectPython, detectRust, detectGo, detectRuby, detectPHP, detectJava];
  let detected = null;
  for (const detector of detectors) {
    detected = await detector(root);
    if (detected) break;
  }
  if (!detected) detected = await detectGeneric(root);

  const readme = await findReadme(root);
  const readmeDescription = extractReadmeDescription(readme);
  const license = detected.license ?? (await findLicense(root));
  const directories = await listTopLevelDirectories(root);
  const ciWorkflows = await detectCI(root);
  const workspace = await detectWorkspaces(root);

  return {
    ...detected,
    name: detected.name ?? path.basename(root),
    description: detected.description ?? readmeDescription ?? null,
    license,
    directories,
    ciWorkflows,
    workspace,
    hasGit: await pathExists(path.join(root, '.git')),
  };
}
