import { render } from '@testing-library/react';
import { ITEMS, type ItemId } from '#lib/items';
import { ItemArt } from './item-art';

it.each(Object.keys(ITEMS) as ItemId[])(
  'has art for %s inside its cells',
  (id) => {
    const { w, h } = ITEMS[id];
    const { container } = render(
      <svg>
        <ItemArt id={id} />
      </svg>,
    );
    const polygons = container.querySelectorAll('polygon');
    expect(polygons.length).toBeGreaterThan(0);
    for (const polygon of polygons) {
      for (const point of polygon.getAttribute('points')!.split(' ')) {
        const [x, y] = point.split(',').map(Number);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(w);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(h);
      }
    }
  },
);
