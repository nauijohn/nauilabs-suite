import type { PointerEvent, Ref } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useRef } from 'react';
import { ITEMS, type ItemId } from '#lib/items';
import { ItemArt } from './item-art';

const order: ItemId[] = [
  'box',
  'sofa',
  'bed',
  'desk',
  'fridge',
  'plant',
  'armchair',
  'wardrobe',
  'washer',
  'tv',
  'lamp',
  'drawers',
  'bookcase',
  'singleBed',
  'officeChair',
  'tvStand',
  'table',
  'chair',
  'coffeeTable',
];

export function ItemTray({
  add,
  grab,
  first,
}: {
  add: (item: ItemId) => void;
  grab: (event: PointerEvent, source: { item: ItemId }) => void;
  first: Ref<HTMLButtonElement>;
}) {
  const track = useRef<HTMLDivElement>(null);
  return (
    <div className="border-t border-border px-3 py-3 sm:px-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="font-sans text-sm font-extrabold">Add furniture</h2>
          <p className="text-xs text-muted-foreground">
            Tap to add or drag into the truck
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Scroll furniture left"
            onClick={() => track.current?.scrollBy({ left: -300 })}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Scroll furniture right"
            onClick={() => track.current?.scrollBy({ left: 300 })}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div ref={track} className="flex gap-2 overflow-x-auto px-1 pb-2 pt-1">
        {order.map((id, index) => {
          const { label, w, h } = ITEMS[id];
          return (
            <Button
              key={id}
              ref={index === 0 ? first : undefined}
              variant="outline"
              aria-label={`Add ${label}`}
              onClick={() => add(id)}
              onPointerDown={(event) => grab(event, { item: id })}
              className="relative flex h-21 w-22 touch-pan-x [touch-action:pan-x_pan-up] cursor-grab flex-col gap-1 border-border bg-card px-1 text-xs font-bold active:cursor-grabbing"
            >
              <Plus
                className="absolute top-1.5 right-1.5 text-muted-foreground"
                size={12}
              />
              <svg
                viewBox={`0 0 ${w} ${h}`}
                aria-hidden="true"
                className="size-10 w-12"
              >
                <ItemArt id={id} />
              </svg>
              {label}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
