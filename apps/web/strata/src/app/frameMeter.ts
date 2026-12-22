/** Frames after load that are not judged: the first few carry the cost of setting up. */
const WARM_UP_FRAMES = 10;
/** A gap this long between frames is a rest, not a slow frame: the scene only draws when something changes. */
const REST_MS = 250;

/**
 * Judges whether a device is keeping up. Feed it the time each moving frame
 * took; once it has seen `frames` of them it says 'ok' or 'slow' and starts
 * again. Slow means the typical frame (the median, so a few hitches are
 * forgiven) took longer than the budget.
 */
export function createFrameMeter(options: { budgetMs: number; frames: number }): { sample(ms: number): 'ok' | 'slow' | null } {
  let warmUp = WARM_UP_FRAMES;
  let seen: number[] = [];
  return {
    sample(ms) {
      if (!(ms >= 0) || ms > REST_MS) return null;
      if (warmUp > 0) {
        warmUp -= 1;
        return null;
      }
      seen.push(ms);
      if (seen.length < options.frames) return null;
      const typical = [...seen].sort((a, b) => a - b)[Math.floor(seen.length / 2)]!;
      seen = [];
      return typical > options.budgetMs ? 'slow' : 'ok';
    },
  };
}
