import { isAxiosError } from 'axios'

/** The RFC 9457 `type` of a failed request, or null when it isn't one. */
export function problemTypeOf(error: unknown): string | null {
  if (!isAxiosError(error)) return null
  const data = error.response?.data as { type?: unknown } | undefined
  return typeof data?.type === 'string' ? data.type : null
}

/** True when the request never got an answer: offline, backend down, CORS, DNS. */
export function isUnreachable(error: unknown): boolean {
  return isAxiosError(error) && error.response === undefined
}

/** Seconds from a 429's `Retry-After` header, or null when absent or unreadable. */
export function retryAfterSeconds(error: unknown): number | null {
  if (!isAxiosError(error) || error.response?.status !== 429) return null
  const value = Number(error.response.headers?.['retry-after'])
  return Number.isFinite(value) && value >= 0 ? value : null
}

/** "in 30 seconds" / "in 4 minutes": for rate-limit messages. */
export function inHowLong(seconds: number): string {
  if (seconds < 60) return `in ${Math.max(1, Math.round(seconds))} seconds`
  const minutes = Math.ceil(seconds / 60)
  return `in ${minutes} minute${minutes === 1 ? '' : 's'}`
}
