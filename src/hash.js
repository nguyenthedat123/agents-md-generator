import crypto from 'node:crypto';

const HASH_PREFIX = 'agents-md-generator:hash:';
const HASH_REGEX = /<!--\s*agents-md-generator:hash:([a-f0-9]+)\s*-->/;
const SNAPSHOT_PREFIX = 'agents-md-generator:snapshot:';
const SNAPSHOT_REGEX = /<!--\s*agents-md-generator:snapshot:([A-Za-z0-9+/=]+)\s*-->/;

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, key) => {
        acc[key] = sortKeysDeep(value[key]);
        return acc;
      }, {});
  }
  return value;
}

/**
 * Returns a canonical (key-order-independent) deep clone of a value, so two
 * structurally equal objects always produce the same JSON string.
 * @param {unknown} value
 */
export function canonicalize(value) {
  return sortKeysDeep(value);
}

function canonicalJSON(metadata) {
  return JSON.stringify(canonicalize(metadata));
}

/**
 * Computes a short, stable hash of scanned project metadata. Two scans that
 * detect the same facts about a project (name, description, commands,
 * frameworks, structure, etc.) always produce the same hash, regardless of
 * object key order.
 * @param {object} metadata
 */
export function computeMetadataHash(metadata) {
  return crypto.createHash('sha256').update(canonicalJSON(metadata)).digest('hex').slice(0, 16);
}

/**
 * Builds the HTML comment marker embedded at the end of generated AGENTS.md
 * files, used by `--check` for a fast up-to-date/stale decision. It's
 * invisible when rendered as Markdown.
 * @param {string} hash
 */
export function buildMarker(hash) {
  return `<!-- ${HASH_PREFIX}${hash} -->`;
}

/**
 * Extracts the hash marker from a previously generated AGENTS.md file, if
 * present.
 * @param {string} content
 */
export function extractMarkerHash(content) {
  const match = content.match(HASH_REGEX);
  return match ? match[1] : null;
}

/**
 * Builds a second HTML comment marker embedding the full scanned metadata
 * (base64-encoded JSON). It lets a future `--check` run explain *what*
 * changed, not just that something did.
 * @param {object} metadata
 */
export function buildSnapshotMarker(metadata) {
  const payload = Buffer.from(canonicalJSON(metadata), 'utf8').toString('base64');
  return `<!-- ${SNAPSHOT_PREFIX}${payload} -->`;
}

/**
 * Extracts and decodes the metadata snapshot from a previously generated
 * AGENTS.md file, if present and valid. Returns `null` for files generated
 * by an older version of this tool (hash marker only) or hand-written
 * files.
 * @param {string} content
 */
export function extractSnapshot(content) {
  const match = content.match(SNAPSHOT_REGEX);
  if (!match) return null;
  try {
    return JSON.parse(Buffer.from(match[1], 'base64').toString('utf8'));
  } catch {
    return null;
  }
}
