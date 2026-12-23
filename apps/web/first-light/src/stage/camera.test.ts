import { describe, expect, it } from 'vitest';
import {
  cameraBlend,
  horizontalOffset,
  viewFor,
  type ViewName,
} from './camera';

const views: ViewName[] = ['hero', 'lever', 'spring', 'glass', 'hood'];
describe('stage camera', () => {
  it.each(views)('%s keeps the front of the machine visible', (view) => {
    expect(viewFor(view).a).toBeGreaterThanOrEqual(-2.3);
    expect(viewFor(view).a).toBeLessThanOrEqual(-0.5);
  });
  it('eases camera changes over 900 ms unless motion is reduced', () => {
    expect(cameraBlend(0, false)).toBe(0);
    expect(cameraBlend(450, false)).toBeGreaterThan(0.45);
    expect(cameraBlend(450, false)).toBeLessThan(0.9);
    expect(cameraBlend(900, false)).toBe(1);
    expect(cameraBlend(0, true)).toBe(1);
  });
  it('centers the machine on phones and reserves desktop space for copy', () => {
    expect(horizontalOffset('hero', 390)).toBe(0);
    expect(horizontalOffset('hero', 1440)).toBe(-288);
    expect(horizontalOffset('glass', 390)).toBe(0);
    expect(horizontalOffset('glass', 1440)).toBeGreaterThan(0);
  });
});
