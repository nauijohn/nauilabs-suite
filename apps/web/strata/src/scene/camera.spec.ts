import { cameraPosition, type CameraView, HOME, homeFor } from './camera';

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
