/**
 * Pure formatting helpers. No DOM, no globals — safe to unit test in Node.
 */

// Control characters cannot appear in a file name; the range is intentional.
// eslint-disable-next-line no-control-regex
const FORBIDDEN_FILENAME_CHARS = /[<>:"/\\|?*\u0000-\u001f]/g;

/**
 * Turn an arbitrary title into a safe, reasonably short file name.
 *
 * Forbidden characters are replaced with a space (so "A/B" does not become
 * "AB"), runs of whitespace collapse, leading/trailing dots and spaces are
 * trimmed, and the result is limited by Unicode code points rather than
 * UTF-16 units so emoji survive intact.
 */
export function sanitizeFileName(name, maxLength = 180) {
  const cleaned = String(name ?? '')
    .replace(FORBIDDEN_FILENAME_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .trim();

  const limited = Array.from(cleaned).slice(0, Math.max(1, maxLength)).join('');
  const trimmed = limited.replace(/[.\s]+$/g, '');

  return trimmed || 'youtube';
}

/** 3723 -> "01-02-03". Hours are not capped. */
export function formatFileTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(hours)}-${pad(minutes)}-${pad(secs)}`;
}

/** 3723 -> "1:02:03", 65 -> "1:05", 5 -> "0:05". */
export function formatClock(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value) => String(value).padStart(2, '0');

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
}

/** 1536 -> "1.5 KB", 5242880 -> "5.0 MB", 0 -> "0 B". */
export function humanBytes(bytes) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = Math.max(0, Number(bytes) || 0);
  let index = 0;

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }

  return index === 0 ? `${Math.round(value)} B` : `${value.toFixed(1)} ${units[index]}`;
}

/**
 * Render a file-name template such as "{title} [{quality}]".
 * Unknown placeholders become empty strings; the base name is always
 * sanitized, and an extension is appended when supplied.
 */
export function buildFileName(template, vars = {}, ext = '') {
  const rendered = String(template ?? '').replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] == null ? '' : String(vars[key]),
  );
  const base = sanitizeFileName(rendered.trim());
  return ext ? `${base}.${ext}` : base;
}
