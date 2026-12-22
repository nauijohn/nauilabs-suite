import { createRandom } from '../random';

describe('createRandom', () => {
  it('replays the same sequence and derives exponential arrivals', () => {
    const first = createRandom('black-friday-v1');
    const second = createRandom('black-friday-v1');

    expect([first.next(), first.next(), first.next()]).toEqual([
      second.next(),
      second.next(),
      second.next(),
    ]);

    const arrival = createRandom('arrival');
    const interval = arrival.exponential(8);
    expect(interval).toBeGreaterThan(0);
    expect(interval).toEqual(createRandom('arrival').exponential(8));
  });

  it('does not depend on JavaScript string ordering', () => {
    expect(createRandom('faultline').next()).not.toEqual(createRandom('Faultline').next());
  });
});
