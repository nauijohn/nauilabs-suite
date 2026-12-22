import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { useDrag } from '#hooks/use-drag';
import type { useLoad } from '#hooks/use-load';
import { ItemTray } from './item-tray';
import { LoadControls, Presets } from './load-controls';
import { money } from './quote-panel';
import { DragPreview, Truck } from './truck';

export function PackingBoard({ state }: { state: ReturnType<typeof useLoad> }) {
  const trayFirst = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const removeFocus = useRef<{ key: string | null } | null>(null);
  const drag = useDrag({
    load: state.load,
    length: state.truck.length,
    onDrop: ({ key, item }, x) => {
      if (key) state.move(key, x);
      else state.add(item, x);
    },
  });

  useLayoutEffect(() => {
    const pending = removeFocus.current;
    if (!pending) return;
    removeFocus.current = null;
    const next =
      pending.key &&
      stage.current?.querySelector<SVGGElement>(
        `[data-piece="${pending.key}"]`,
      );
    if (next) next.focus();
    else trayFirst.current?.focus();
  }, [state.load]);

  function remove(key: string) {
    const index = state.load.findIndex((item) => item.key === key);
    const next = state.load[index + 1] ?? state.load[index - 1];
    removeFocus.current = { key: next?.key ?? null };
    state.remove(key, next?.key ?? null);
  }

  function keyPress(event: KeyboardEvent, key: string) {
    if (
      ![
        'ArrowLeft',
        'ArrowRight',
        'Delete',
        'Backspace',
        'Enter',
        ' ',
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') state.nudge(key, -1);
    else if (event.key === 'ArrowRight') state.nudge(key, 1);
    else if (event.key === 'Delete' || event.key === 'Backspace') remove(key);
    else state.select(key);
  }

  return (
    <div
      className="min-w-0 border border-foreground bg-card"
      {...drag.handlers}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-border px-3 py-2.5 sm:px-5">
        <p className="font-sans text-sm font-extrabold">Pack your truck</p>
        <Presets state={state} />
      </div>
      <div
        ref={stage}
        className="relative isolate bg-secondary px-1 pt-4 sm:px-4 sm:pt-5"
      >
        <div className="flex items-center justify-between gap-2 px-2 text-[0.65rem] font-extrabold tracking-widest uppercase sm:px-0 sm:text-xs">
          <span>{state.truck.label}</span>
          <span>
            {state.load.length} {state.load.length === 1 ? 'piece' : 'pieces'}{' '}
            packed
          </span>
        </div>
        <Truck
          {...state}
          space={drag.space}
          preview={drag.preview}
          onSelect={state.select}
          onKey={keyPress}
          onGrab={drag.start}
        />
        {drag.preview && (
          <span className="pointer-events-none absolute right-2 bottom-2 rounded-sm bg-foreground px-2 py-1 text-xs font-bold text-background">
            {drag.preview.column === null
              ? 'Drop inside the cargo bay'
              : drag.preview.landing === null
                ? "Won't fit here"
                : 'Release to place'}
          </span>
        )}
      </div>
      <LoadControls state={state} remove={remove} />
      <ItemTray add={state.add} grab={drag.start} first={trayFirst} />
      {drag.preview && <DragPreview preview={drag.preview} />}
      <div className="flex min-h-10 items-center justify-between gap-2 border-t border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground sm:px-5">
        <output>
          {state.notice}
          <span className="sr-only">
            {' '}
            {state.load.length} {state.load.length === 1 ? 'piece' : 'pieces'}{' '}
            packed. {state.truck.label}.{' '}
            {state.quote
              ? `Total ${money(state.quote.total)}.`
              : 'No price yet.'}
          </span>
        </output>
        {state.canUndo && (
          <Button variant="outline" size="sm" onClick={state.undo}>
            Undo
          </Button>
        )}
      </div>
    </div>
  );
}
