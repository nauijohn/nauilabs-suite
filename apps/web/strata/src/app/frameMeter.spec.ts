import { createFrameMeter } from './frameMeter';

const meter = () => createFrameMeter({ budgetMs: 33.4, frames: 45 });
const feed = (to: ReturnType<typeof meter>, ms: number, times: number) => Array.from({ length: times }, () => to.sample(ms));

describe('createFrameMeter', () => {
  it('says nothing until it has seen enough frames, not counting the first ten after load', () => {
    const made = meter();
    expect(feed(made, 16, 10 + 44).filter((verdict) => verdict !== null)).toEqual([]);
    expect(made.sample(16)).toBe('ok');
  });

  it('calls frames that mostly miss the budget slow', () => {
    const made = meter();
    feed(made, 40, 10 + 44);
    expect(made.sample(40)).toBe('slow');
  });

  it('forgives a slow start: the first ten frames are not judged', () => {
    const made = meter();
    feed(made, 200, 10);
    feed(made, 16, 44);
    expect(made.sample(16)).toBe('ok');
  });

  it('forgives a few hitches among quick frames', () => {
    const made = meter();
    feed(made, 16, 10 + 40);
    feed(made, 120, 4);
    expect(made.sample(16)).toBe('ok');
  });

  it('does not count a rest between movements as a frame', () => {
    const made = meter();
    feed(made, 16, 10 + 40);
    expect(feed(made, 4000, 30).filter((verdict) => verdict !== null)).toEqual([]);
    feed(made, 16, 4);
    expect(made.sample(16)).toBe('ok');
  });

  it('starts measuring afresh after each verdict', () => {
    const made = meter();
    feed(made, 16, 10 + 45);
    expect(feed(made, 40, 44).filter((verdict) => verdict !== null)).toEqual([]);
    expect(made.sample(40)).toBe('slow');
  });
});
