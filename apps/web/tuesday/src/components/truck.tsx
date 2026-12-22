import type { KeyboardEvent, PointerEvent, Ref } from 'react';
import { BRAND } from '#lib/brand';
import { ITEMS, type ItemId } from '#lib/items';
import { CARGO_HEIGHT, type Load, type Truck as TruckSize } from '#lib/packing';
import type { Preview } from '#hooks/use-drag';
import { ItemArt } from './item-art';

function Wheel({ x }: { x: number }) {
  return (
    <g>
      <circle cx={x} cy={1.4} r={2.15} className="fill-foreground" />
      <circle cx={x} cy={1.4} r={1.15} className="fill-grid" />
      <circle cx={x} cy={1.4} r={0.52} className="fill-art-steel" />
    </g>
  );
}

interface Props {
  truck: TruckSize;
  load: Load;
  selectedKey: string | null;
  animatedKey: string | null;
  preview: Preview | null;
  space: Ref<SVGGElement>;
  onSelect: (key: string) => void;
  onKey: (event: KeyboardEvent, key: string) => void;
  onGrab: (event: PointerEvent, source: { item: ItemId; key: string }) => void;
}

export function Truck({
  truck,
  load,
  selectedKey,
  animatedKey,
  preview,
  space,
  onSelect,
  onKey,
  onGrab,
}: Props) {
  const { length } = truck;
  const scale = length === 28 ? 1.5 : length === 42 ? 1.26 : 1;
  const offset = (78 - (length + 10) * scale) / 2 + 10 * scale;
  const counts = new Map<ItemId, number>();
  const indices = new Map<ItemId, number>();
  for (const { item } of load) counts.set(item, (counts.get(item) ?? 0) + 1);

  return (
    <svg
      viewBox="0 -26 78 34"
      className="block w-full overflow-visible select-none"
      aria-label="Cutaway moving truck"
    >
      <defs>
        <pattern
          id="cargo-grid"
          width="1"
          height="1"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 1V0H1"
            fill="none"
            strokeWidth=".07"
            className="stroke-grid"
          />
        </pattern>
      </defs>
      <g
        ref={space}
        transform={`translate(${offset} 0) scale(${scale})`}
        className="motion-safe:transition-[transform] motion-safe:duration-250"
      >
        <path
          d="M-12 3.65H-4 M-2.8 3.65H0"
          fill="none"
          strokeWidth=".18"
          className="stroke-input"
        />

        {/* Chassis and cab */}
        <path d={`M-9 0H${length + 1}V1.5H-9Z`} className="fill-truck-dark" />
        <path
          d="M-10 1V-4.3Q-10-5.3-9.1-5.7L-7.8-8.9Q-7.55-9.5-6.85-9.5H-1V1Z"
          className="fill-truck"
        />
        <path d="M-8.75-5.7L-7.45-8.7H-3.6V-5.7Z" className="fill-cargo" />
        <path d="M-3.6-8.7H-2V-5.7H-3.6Z" className="fill-grid" />
        <path
          d="M-3.6-8.85V-.5H-1.8M-3.1-4.8H-2.35"
          fill="none"
          strokeWidth=".17"
          className="stroke-truck-dark"
        />
        <path d="M-10-3.35H-8.8V-2.68H-10Z" className="fill-primary" />
        <path d="M-10.2-.5H-7.5V.8H-10.2Z" className="fill-truck-dark" />

        {/* Box frame, body and floor */}
        <rect
          x="-.65"
          y="-16.6"
          width={length + 1.5}
          height="17.1"
          rx=".55"
          className="fill-truck motion-safe:transition-[width] motion-safe:duration-250"
        />
        <rect
          x="0"
          y={-CARGO_HEIGHT}
          width={length}
          height={CARGO_HEIGHT}
          className="fill-cargo motion-safe:transition-[width] motion-safe:duration-250"
        />
        <rect
          x="0"
          y={-CARGO_HEIGHT}
          width={length}
          height={CARGO_HEIGHT}
          fill="url(#cargo-grid)"
          className="motion-safe:transition-[width] motion-safe:duration-250"
        />
        <text
          x=".75"
          y="-13.25"
          fontSize="3"
          className="fill-cargo font-display uppercase tracking-tight"
          aria-hidden="true"
        >
          {BRAND}
        </text>
        <text
          x="17.5"
          y="-13.35"
          fontSize=".92"
          letterSpacing=".17"
          className="fill-cargo font-sans font-bold"
          aria-hidden="true"
        >
          MOVING CO.
        </text>
        <path
          d="M.2-16h1.2l-.24.18H0Zm1.45 0h.75l-.24.18H1.4Z"
          className="fill-primary"
        />

        <g
          transform={`translate(${length} 0)`}
          className="motion-safe:transition-[transform] motion-safe:duration-250"
        >
          <path
            d="M.46-12V.1"
            strokeWidth=".28"
            className="stroke-truck-dark"
          />
          <path
            d="M.25-10.1H.93M.25-2.2H.93"
            strokeWidth=".28"
            className="stroke-grid"
          />
          <path d="M.8-.65H1.27V.22H.8Z" className="fill-primary" />
          <Wheel x={-4.2} />
        </g>
        <Wheel x={-6.7} />

        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- SVG has no native group element with an accessible name. */}
        <g role="group" aria-label="Packed items">
          {load.map(({ key, item, x, y }) => {
            const { w, h, label } = ITEMS[item];
            const number = (indices.get(item) ?? 0) + 1;
            indices.set(item, number);
            const active = key === selectedKey;
            return (
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- SVG has no native button; keyboard actions are supplied below.
              <g
                key={key}
                data-piece={key}
                role="button"
                tabIndex={0}
                aria-label={
                  counts.get(item) === 1 ? label : `${label} ${number}`
                }
                aria-pressed={active}
                transform={`translate(${x} ${-y - h})`}
                onFocus={() => onSelect(key)}
                onClick={() => onSelect(key)}
                onKeyDown={(event) => onKey(event, key)}
                onPointerDown={(event) => onGrab(event, { item, key })}
                className={`group/piece cursor-grab touch-none outline-none active:cursor-grabbing ${preview?.key === key ? 'opacity-30' : ''}`}
              >
                <rect width={w} height={h} fill="transparent" />
                <g
                  key={`${x},${y}`}
                  className={
                    key === animatedKey && preview?.key !== key
                      ? 'motion-safe:animate-settle'
                      : ''
                  }
                >
                  <ItemArt id={item} />
                </g>
                <rect
                  width={w}
                  height={h}
                  rx=".1"
                  fill="none"
                  strokeWidth=".17"
                  strokeDasharray=".46 .18"
                  pointerEvents="none"
                  className={`group-focus-visible/piece:stroke-foreground ${active ? 'stroke-truck' : 'stroke-transparent'}`}
                />
              </g>
            );
          })}
        </g>

        {preview?.column != null && preview.landing != null && (
          <rect
            x={preview.column}
            y={-preview.landing - ITEMS[preview.item].h}
            width={ITEMS[preview.item].w}
            height={ITEMS[preview.item].h}
            rx=".14"
            fillOpacity=".45"
            strokeWidth=".22"
            strokeDasharray=".55 .25"
            className="pointer-events-none fill-primary stroke-truck"
          />
        )}
        <path
          d={`M0 0H${length}`}
          strokeWidth=".25"
          className="pointer-events-none stroke-truck-dark"
        />
      </g>
    </svg>
  );
}

export function DragPreview({ preview }: { preview: Preview }) {
  const { w, h } = ITEMS[preview.item];
  return (
    <svg
      data-testid="drag-preview"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full overflow-visible"
    >
      <svg
        x={preview.x}
        y={preview.y}
        width={preview.width}
        height={(preview.width * h) / w}
        viewBox={`0 0 ${w} ${h}`}
        opacity=".82"
      >
        <ItemArt id={preview.item} />
      </svg>
    </svg>
  );
}
