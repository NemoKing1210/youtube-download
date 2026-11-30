/**
 * Extract the inline `ytInitialPlayerResponse` object from a YouTube page.
 *
 * YouTube embeds a large JSON object in a script tag. Regex cannot balance
 * braces, so this walks the text byte by byte while respecting string
 * literals and escapes.
 */

export function extractPlayerResponse(html) {
  const text = String(html ?? '');
  const markerIndex = text.indexOf('ytInitialPlayerResponse');
  if (markerIndex === -1) return null;

  const equalsIndex = text.indexOf('=', markerIndex + 'ytInitialPlayerResponse'.length);
  if (equalsIndex === -1) return null;

  const start = text.indexOf('{', equalsIndex);
  if (start === -1) return null;

  // Only whitespace may separate "=" from "{"; otherwise the value is not an object.
  if (text.slice(equalsIndex + 1, start).trim() !== '') return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
    } else if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, index + 1));
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}
