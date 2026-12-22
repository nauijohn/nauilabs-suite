import { memo } from 'react';
import art from '../art/items.generated.json';
import type { ItemId } from '#lib/items';

const materials: Record<string, string> = {
  _defaultMat: 'fill-art-pine stroke-art-pine',
  carpet: 'fill-art-cloth stroke-art-cloth',
  carpetWhite: 'fill-art-linen stroke-art-linen',
  glass: 'fill-art-glass stroke-art-glass',
  lamp: 'fill-art-lamp stroke-art-lamp',
  metal: 'fill-art-metal stroke-art-metal',
  metalDark: 'fill-art-black stroke-art-black',
  metalLight: 'fill-art-linen stroke-art-linen',
  metalMedium: 'fill-art-steel stroke-art-steel',
  plant: 'fill-art-leaf stroke-art-leaf',
  wood: 'fill-art-oak stroke-art-oak',
  woodDark: 'fill-art-walnut stroke-art-walnut',
};
const pine = 'fill-art-pine stroke-art-pine';
const walnut = 'fill-art-walnut stroke-art-walnut';
const wood = {
  bookcase: walnut,
  wardrobe: pine,
  box: pine,
  desk: walnut,
  tvStand: walnut,
};
const shade = ['brightness-75', '', 'brightness-90'];

export const ItemArt = memo(function ItemArt({ id }: { id: ItemId }) {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {art[id].map(({ m, s, p }, index) => (
        <polygon
          key={index}
          points={p}
          strokeWidth={0.035}
          strokeLinejoin="round"
          className={`${(m === 'wood' && wood[id as keyof typeof wood]) || materials[m] || pine} ${shade[s]}`}
        />
      ))}
    </g>
  );
});
