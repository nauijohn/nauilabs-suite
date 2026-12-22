export type ShareOutcome = 'shared' | 'copied' | 'selectable' | 'cancelled';

export async function shareChallenge(text: string): Promise<ShareOutcome> {
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Faultline — Survive Black Friday',
        text,
      });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        return 'cancelled';
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
  } catch {
    return 'selectable';
  }
  return 'selectable';
}
