/** Removes credentials from anything that is logged, audited or shown (sections 22 and 29). */
const KEY = /(pass(word|phrase)?|secret|token|api[-_]?key|authorization|cookie|otp|totp|pin|cvv|credential|ciphertext|recovery|private)/i;
const VALUE: RegExp[] = [
  /\b(sk|pk|rk)-[A-Za-z0-9_-]{12,}/g,
  /\b(PK|AK|CK)[A-Z0-9]{16,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\bAIza[0-9A-Za-z_-]{20,}/g,
  /\b\d{8,10}:[A-Za-z0-9_-]{30,}\b/g,
];
export function redactText(s: string) {
  return VALUE.reduce((a, r) => a.replace(r, '[REDACTED]'), s);
}
export function redact<T>(v: T, depth = 0): T {
  if (typeof v === 'string') return redactText(v) as T;
  if (v === null || typeof v !== 'object' || depth > 8) return v;
  if (v instanceof Date || typeof (v as any).toJSON === 'function') return v;
  if (Array.isArray(v)) return v.map((x) => redact(x, depth + 1)) as T;
  return Object.fromEntries(
    Object.entries(v as object).map(([k, x]) => [k, KEY.test(k) && x !== null && typeof x !== 'boolean' ? '[REDACTED]' : redact(x, depth + 1)]),
  ) as T;
}
