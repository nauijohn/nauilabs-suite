/**
 * A post-sign-in destination taken from the URL, limited to paths on this
 * site. Anything else (absolute URLs, protocol-relative `//evil.example`,
 * backslash tricks) falls back to home, so a crafted link can't send someone
 * off-site right after they type their password.
 */
export function safeRedirect(target: unknown, fallback = '/'): string {
  if (typeof target !== 'string') return fallback
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback
  return target
}
