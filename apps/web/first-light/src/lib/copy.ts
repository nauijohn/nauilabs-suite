import { type Shot, type Taste } from './shot';

export const TASTES: Record<Taste, { headline: string; explanation: string }> =
  {
    sour: {
      headline: 'Sharp and sour.',
      explanation: 'The water left before it reached the sweetness.',
    },
    balanced: {
      headline: 'Sweet and even.',
      explanation: 'You landed where most people like their coffee.',
    },
    bitter: {
      headline: 'Dark and bitter.',
      explanation: 'The water stayed long enough to take the harsh parts too.',
    },
    uneven: {
      headline: 'Sour and bitter at once.',
      explanation:
        'The grind was so fine that it clogged. Water squeezed through a few gaps and missed the rest.',
    },
  };

export function advice(shot: Shot): string {
  switch (shotTaste(shot)) {
    case 'sour':
      return shot.grind >= 5
        ? 'Try a finer grind.'
        : 'Let it run a little longer.';
    case 'balanced':
      return 'Now try it one step finer.';
    case 'bitter':
      return 'Take the glass a little sooner.';
    case 'uneven':
      return 'Go coarser, or pull more gently.';
  }
}

import { taste as shotTaste } from './shot';

export function grindName(grind: number): string {
  if (grind <= 2) return 'Very fine';
  if (grind <= 4) return 'Fine';
  if (grind <= 7) return 'Medium';
  return 'Coarse';
}
