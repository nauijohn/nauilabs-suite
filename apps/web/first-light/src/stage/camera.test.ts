import { describe, expect, it } from 'vitest';
import { viewFor, type ViewName } from './camera';

const views: ViewName[] = ['hero', 'lever', 'spring', 'glass', 'hood'];
describe('stage camera', () => {
  it.each(views)('%s keeps the front of the machine visible', (view) => {
    expect(viewFor(view, 1.6).a).toBeGreaterThanOrEqual(-2.3);
    expect(viewFor(view, 1.6).a).toBeLessThanOrEqual(-0.5);
  });
  it('moves the hero camera back on a phone', () => {
    expect(viewFor('hero', 0.5).distance).toBeGreaterThan(
      viewFor('hero', 1.6).distance,
    );
  });
});
