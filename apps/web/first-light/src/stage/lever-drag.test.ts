import { describe, expect, it } from 'vitest';
import { pullFromDrag } from './lever-drag';

describe('pullFromDrag', () => {
  it('maps downward travel to a clamped pull', () => {
    expect(pullFromDrag(100, 100, 200)).toBe(0);
    expect(pullFromDrag(100, 50, 200)).toBe(0);
    expect(pullFromDrag(100, 300, 200)).toBe(1);
    expect(pullFromDrag(100, 400, 200)).toBe(1);
    expect(pullFromDrag(100, 200, 200)).toBe(0.5);
  });
});
