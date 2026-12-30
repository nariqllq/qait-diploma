const PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{20,}/g,
  /\bAIza[0-9A-Za-z_-]{35}/g,
  /\bgh[pousr]_[A-Za-z0-9]{36,}/g,
  /\bgithub_pat_[A-Za-z0-9_]{40,}/g,
  /\bglpat-[A-Za-z0-9_-]{20,}/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
];

/** Body of a PEM key, with an optional line number and diff mark in front. */
const KEY_BODY = /^\s*\d*\s*[+-]?\s*(?:[A-Za-z0-9+/=]*|[A-Za-z-]+: \S+)$/;

/**
 * Removes well-known kinds of secrets. Line count is preserved, so line numbers stay correct.
 * This is a safety net: it cannot recognise an arbitrary password.
 */
export function redactSecrets(text: string): string {
  let inKey = false;
  return text
    .split('\n')
    .map((line) => {
      const begins = /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(line);
      const ends = /-----END [A-Z ]*PRIVATE KEY-----/.test(line);
      if (begins || (inKey && (ends || KEY_BODY.test(line)))) {
        inKey = !ends;
        return '[REDACTED]';
      }
      inKey = false;
      return PATTERNS.reduce((result, pattern) => result.replace(pattern, '[REDACTED]'), line);
    })
    .join('\n');
}

/** For provider errors: they may quote the key, a masked key or a cloud project number. */
export function hideKey(text: string, key: string): string {
  return text.replaceAll(key, '[key]').replace(/\S*\*{2,}\S*/g, '[key]').replace(/\b\d{9,}\b/g, '[number]');
}
