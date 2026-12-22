import { createFrameMeter, FRAME_BUDGET_MS, FRAMES_WATCHED } from './frameMeter';

const meter = () => createFrameMeter({ budgetMs: 33.4, frames: 45 });
const watching = () => createFrameMeter({ budgetMs: FRAME_BUDGET_MS, frames: FRAMES_WATCHED });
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

  describe('fed the time of each frame', () => {
    it('judges frames that follow one another without a rest', () => {
      const made = watching();
      let now = 1000;
      const verdicts = Array.from({ length: 10 + FRAMES_WATCHED + 1 }, () => made.frame((now += 60)));

      expect(verdicts.at(-1)).toBe('slow');
      expect(verdicts.slice(0, -1).filter((verdict) => verdict !== null)).toEqual([]);
    });

    it('never calls a quick device slow for drawing one frame at a time, as when a pointer drifts over the model', () => {
      const made = watching();
      let now = 1000;
      const verdicts = Array.from({ length: 400 }, () => {
        // One frame, then nothing more to draw until the pointer reaches the next building 90 ms later.
        const verdict = made.frame((now += 90));
        made.rest();
        return verdict;
      });

      expect(verdicts.filter((verdict) => verdict !== null)).toEqual([]);
    });

    it('judges only the frames inside each burst when the scene draws in short bursts', () => {
      const made = watching();
      let now = 1000;
      const verdicts: (string | null)[] = [];
      // A held arrow key: two frames 8 ms apart, then a 110 ms wait for the key to repeat.
      for (let burst = 0; burst < 200; burst += 1) {
        verdicts.push(made.frame((now += 110)), made.frame((now += 8)));
        made.rest();
      }

      expect(verdicts).toContain('ok');
      expect(verdicts).not.toContain('slow');
    });

    it('does not call a screen held to thirty frames a second slow', () => {
      const made = watching();
      let now = 1000;
      // A phone saving power draws thirty frames a second, give or take a millisecond.
      const verdicts = Array.from({ length: 300 }, (_, frame) => made.frame((now += frame % 2 === 0 ? 34.4 : 32.3)));

      expect(verdicts).toContain('ok');
      expect(verdicts).not.toContain('slow');
    });
  });
});
