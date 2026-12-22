import { cameraPosition, type CameraView, framedFor, HOME, homeFor, tweenView, viewFrom } from './camera';

const view = (over: Partial<CameraView>): CameraView => ({ target: [100, 200], distance: 1000, azimuth: 0, polar: 0, ...over });

describe('cameraPosition', () => {
  it('hangs straight above the target when looking straight down', () => {
    const [x, y, z] = cameraPosition(view({}));
    expect(x).toBeCloseTo(100);
    expect(y).toBeCloseTo(1000);
    expect(z).toBeCloseTo(-200);
  });

  it('stands to the south when looking north, north being minus z', () => {
    const [x, y, z] = cameraPosition(view({ polar: 90 }));
    expect(x).toBeCloseTo(100);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(-200 + 1000);
  });

  it('stands to the west when looking east', () => {
    const [x, , z] = cameraPosition(view({ azimuth: 90, polar: 90 }));
    expect(x).toBeCloseTo(100 - 1000);
    expect(z).toBeCloseTo(-200);
  });
});

describe('homeFor', () => {
  it('is the home view on a wide window', () => {
    expect(homeFor(1.9)).toEqual(HOME);
  });

  it('stands further back on a narrow window, so the island still fits across it', () => {
    expect(homeFor(0.6).distance).toBeGreaterThan(HOME.distance * 1.5);
    expect(homeFor(0.6).target).toEqual(HOME.target);
  });
});

describe('tweenView', () => {
  const from = view({ target: [0, 0], distance: 1000, azimuth: 10, polar: 20 });
  const to = view({ target: [400, -800], distance: 3000, azimuth: 50, polar: 60 });

  it('starts at the view it leaves and ends exactly on the view it flies to', () => {
    expect(tweenView(from, to, 0)).toEqual(from);
    expect(tweenView(from, to, 1)).toEqual(to);
  });

  it('is part of the way along every measure in between', () => {
    const half = tweenView(from, to, 0.5);
    expect(half.target[0]).toBeCloseTo(200);
    expect(half.target[1]).toBeCloseTo(-400);
    expect(half.azimuth).toBeCloseTo(30);
    expect(half.polar).toBeCloseTo(40);
    expect(half.distance).toBeGreaterThan(1000);
    expect(half.distance).toBeLessThan(3000);
  });

  it('turns the short way round, through north, not the long way', () => {
    const half = tweenView(view({ azimuth: 350 }), view({ azimuth: 20 }), 0.5);
    expect((half.azimuth + 360) % 360).toBeCloseTo(5);
    const back = tweenView(view({ azimuth: 20 }), view({ azimuth: 350 }), 0.5);
    expect((back.azimuth + 360) % 360).toBeCloseTo(5);
  });

  it('holds the ends when asked for a moment before the start or after the end', () => {
    expect(tweenView(from, to, -1)).toEqual(from);
    expect(tweenView(from, to, 2)).toEqual(to);
  });
});

describe('viewFrom', () => {
  it('reads back the view a camera position was made from', () => {
    const made = view({ target: [-1200, 3400], distance: 5200, azimuth: 300, polar: 58 });
    const read = viewFrom(cameraPosition(made), made.target);
    expect(read.target).toEqual(made.target);
    expect(read.distance).toBeCloseTo(5200);
    expect(read.azimuth).toBeCloseTo(300);
    expect(read.polar).toBeCloseTo(58);
  });

  it('calls straight down north-facing, where no bearing can be read', () => {
    const read = viewFrom([100, 1000, -200], [100, 200]);
    expect(read.azimuth).toBe(0);
    expect(read.polar).toBeCloseTo(0);
  });
});

describe('framedFor', () => {
  it('leaves any view alone on a wide window', () => {
    expect(framedFor(HOME, 1.8)).toEqual(HOME);
  });

  it('stands a far view further back on a narrow window, as the home view does', () => {
    expect(framedFor(HOME, 0.6)).toEqual(homeFor(0.6));
  });

  it('leaves a close view of one building alone, however narrow the window', () => {
    const close = view({ distance: 2400 });
    expect(framedFor(close, 0.5)).toEqual(close);
  });
});
