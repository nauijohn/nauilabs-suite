import { Base64 } from 'effect/encoding'

/**
 * An HTTP Basic `Authorization` header. Effect's Base64 encodes UTF-8, the
 * same encoding the backend decodes with, so emails and passwords with
 * non-ASCII characters (and colons in the password) survive the trip.
 */
export function basicAuthHeader(username: string, password: string): string {
  return `Basic ${Base64.encode(`${username}:${password}`)}`
}
