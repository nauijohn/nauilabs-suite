export type Taste = 'sour' | 'balanced' | 'bitter' | 'uneven';
/** grind: 1 (finest) to 11 (coarsest). pull: 0 to 1, how far the lever was drawn. grams: coffee in the glass. */
export interface Shot {
  grind: number;
  pull: number;
  grams: number;
}

export const DOSE_G = 20;
export const MAX_GRAMS = 60;
export const MIN_PULL = 0.25;
export const SWEET = { low: 17, high: 23 } as const;
/** The pour runs this many times faster than real life. */
export const PLAYBACK = 3;

const grindSetting = (grind: number) => 1.1 + (grind - 1) * 0.29;
export const pressureBar = (pull: number) =>
  4 + Math.min(1, Math.max(0, pull)) * 5;

export function gramsPerSecond({
  grind,
  pull,
}: Pick<Shot, 'grind' | 'pull'>): number {
  return (40 * grindSetting(grind) * pressureBar(pull)) / (46 * 6);
}

/** Percentage of the dry coffee that ends up in the glass. */
export function extraction({ grind, pull, grams }: Shot): number {
  const gs = grindSetting(grind);
  const clogging = gs >= 1.7 ? 1 : (gs / 1.7) ** 1.25;
  const rate =
    0.81 * (1.7 / gs) ** 0.76 * clogging * (6 / pressureBar(pull)) ** 0.12;
  return 28 * (1 - Math.exp((-rate * grams) / DOSE_G));
}

export function taste(shot: Shot): Taste {
  if (shot.grind <= 2 && pressureBar(shot.pull) >= 7) return 'uneven';
  const percent = extraction(shot);
  if (percent < SWEET.low) return 'sour';
  return percent > SWEET.high ? 'bitter' : 'balanced';
}
