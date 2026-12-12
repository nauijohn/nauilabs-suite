/**
 * How a launch's author is shown until profiles (display name + @handle) land.
 * Your own launches use your email's local part; anyone else's use their id,
 * shortened when it is a UUID so the feed doesn't fill with hex.
 */
export interface AuthorLabel {
  readonly name: string
  readonly handle: string
  readonly initials: string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function initialsOf(name: string): string {
  const parts = name.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : name.slice(0, 2)
  return letters.toUpperCase()
}

export function selfLabel(email: string): AuthorLabel {
  const local = email.split('@')[0] || email
  return { name: local, handle: `@${local}`, initials: initialsOf(local) }
}

export function authorLabel(authorId: string, me: { readonly id: string; readonly email: string } | null): AuthorLabel {
  if (me && authorId === me.id) return selfLabel(me.email)
  if (UUID.test(authorId)) {
    const short = authorId.slice(0, 8)
    return { name: 'Orbit member', handle: `@${short}`, initials: 'OM' }
  }
  return { name: authorId, handle: `@${authorId}`, initials: initialsOf(authorId) }
}
