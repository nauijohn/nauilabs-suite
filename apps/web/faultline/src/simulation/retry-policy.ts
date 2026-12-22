export const MAX_ATTEMPTS = 3;

export function nextRetryDelayMs(
  completedAttempt: number,
  baseDelayMs: number,
  random: () => number,
): number | null {
  if (completedAttempt < 1 || completedAttempt >= MAX_ATTEMPTS) return null;
  const backoff = baseDelayMs * 2 ** (completedAttempt - 1);
  return Math.ceil(backoff + random() * baseDelayMs);
}
