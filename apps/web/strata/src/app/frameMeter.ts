/**
 * A frame should take no longer than this: twenty-five frames a second. It
 * sits well clear of thirty, which is what a phone saving power draws at.
 */
export const FRAME_BUDGET_MS = 40;
/** How many moving frames are watched before saying whether the device keeps up. */
export const FRAMES_WATCHED = 45;

/** Frames after load that are not judged: the first few carry the cost of setting up. */
const WARM_UP_FRAMES = 10;
/** A gap this long between frames is a rest, not a slow frame: the scene only draws when something changes. */
const REST_MS = 250;

export type FrameMeter = {
  /** The time one moving frame took. */
  sample(ms: number): 'ok' | 'slow' | null;
  /** A frame was drawn at this time, by the page's clock. Only a frame that follows another without a rest is judged. */
  frame(now: number): 'ok' | 'slow' | null;
  /** The scene has stopped drawing: whenever the next frame comes, the wait for it says nothing about the device. */
  rest(): void;
};

/**
 * Judges whether a device is keeping up. Tell it when each frame is drawn and
 * when the scene stops drawing; once it has seen `frames` frames that
 * followed straight on from another it says 'ok' or 'slow' and starts again.
 * Slow means the typical frame (the median, so a few hitches are forgiven)
 * took longer than the budget.
 */
export function createFrameMeter(options: { budgetMs: number; frames: number }): FrameMeter {
  let warmUp = WARM_UP_FRAMES;
  let seen: number[] = [];
  /** When the frame before this one was drawn, unless the scene has rested since. */
  let last: number | null = null;
  return {
    frame(now) {
      const took = last === null ? null : now - last;
      last = now;
      return took === null ? null : this.sample(took);
    },
    rest() {
      last = null;
    },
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
