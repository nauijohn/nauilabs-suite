/**
 * The `type` URI of an RFC 9457 problem. The backend stamps it on each error
 * class; clients compare against it to decide what to show. This file imports
 * nothing, so a client can use it without pulling in the HTTP API module.
 */
export const problemType = (slug: string): string => `https://nauilabs.dev/problems/${slug}`
