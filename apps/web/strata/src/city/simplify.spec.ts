import { simplifyRing } from './simplify';

describe('simplifyRing', () => {
  it('drops points that sit on a straight edge', () => {
    const ring = [0, 0, 5, 0.01, 10, 0, 10, 5, 10, 10, 0, 10];
    expect(simplifyRing(ring, 0.5)).toEqual([0, 0, 10, 0, 10, 10, 0, 10]);
  });

  it('keeps corners that are further out than the tolerance', () => {
    const ring = [0, 0, 10, 0, 10, 10, 5, 13, 0, 10];
    expect(simplifyRing(ring, 0.5)).toEqual(ring);
  });

  it('never flattens a ring into a line', () => {
    const square = [0, 0, 10, 0, 10, 10, 0, 10];
    expect(simplifyRing(square, 1000)).toEqual(square);
  });

  it('leaves a triangle alone', () => {
    expect(simplifyRing([0, 0, 4, 0, 2, 3], 0.5)).toEqual([0, 0, 4, 0, 2, 3]);
  });
});
