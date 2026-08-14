import crypto from 'node:crypto';

const MARKER_PREFIX = 'agents-md-generator:hash:';
const MARKER_REGEX = /<!--\s*agents-md-generator:hash:([a-f0-9]+)\s*-->/;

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
 * Computes a short, stable hash of scanned project metadata. Two scans that
 * detect the same facts about a project (name, description, commands,
 * frameworks, structure, etc.) always produce the same hash, regardless of
 * object key order.
 * @param {object} metadata
 */
export function computeMetadataHash(metadata) {
  const canonical = sortKeysDeep(metadata);
  return crypto.createHash('sha256').update(JSON.stringify(canonical)).digest('hex').slice(0, 16);
}

/**
 * Builds the HTML comment marker embedded at the end of generated AGENTS.md
 * files. It's invisible when rendered as Markdown, and lets `--check`
 * detect drift between the project and the generated file even after a
 * maintainer has hand-edited the rest of the content.
 * @param {string} hash
 */
export function buildMarker(hash) {
  return `<!-- ${MARKER_PREFIX}${hash} -->`;
}

/**
 * Extracts the marker hash from a previously generated AGENTS.md file, if
 * present.
 * @param {string} content
 */
export function extractMarkerHash(content) {
  const match = content.match(MARKER_REGEX);
  return match ? match[1] : null;
}
