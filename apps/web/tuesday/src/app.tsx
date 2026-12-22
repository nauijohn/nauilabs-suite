import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { Booking } from '#components/booking';
import { MobileTotal } from '#components/mobile-total';
import { MovingDay } from '#components/moving-day';
import { SiteFooter } from '#components/site-footer';
import { SiteHeader } from '#components/site-header';
import { Worries } from '#components/worries';
import { schedule } from '#lib/quote';
import { ItemTray } from '#components/item-tray';
import { LoadControls, Presets } from '#components/load-controls';
import { money, QuotePanel } from '#components/quote-panel';
import { DragPreview, Truck } from '#components/truck';
import { useDrag } from '#hooks/use-drag';
import { useLoad } from '#hooks/use-load';
import { createSounds, type Sound } from '#lib/sound';

export function App() {
  const [sound, setSound] = useState(false);
  const audio = useRef<ReturnType<typeof createSounds> | null>(null);
  const state = useLoad((effect: Sound) => { if (sound) audio.current?.(effect); });
  const trayFirst = useRef<HTMLButtonElement>(null);
  const booking = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const removeFocus = useRef<{ key: string | null } | null>(null);
  const drag = useDrag({
    load: state.load, length: state.truck.length,
    onDrop: ({ key, item }, x) => {
      if (key) state.move(key, x);
      else state.add(item, x);
    },
  });

  useLayoutEffect(() => {
    const pending = removeFocus.current;
    if (!pending) return;
    removeFocus.current = null;
    const next = pending.key && stage.current?.querySelector<SVGGElement>(`[data-piece="${pending.key}"]`);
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
    if (!['ArrowLeft', 'ArrowRight', 'Delete', 'Backspace', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') state.nudge(key, -1);
    else if (event.key === 'ArrowRight') state.nudge(key, 1);
    else if (event.key === 'Delete' || event.key === 'Backspace') remove(key);
    else state.select(key);
  }

  function toggleSound(enabled: boolean) {
    if (enabled) audio.current ??= createSounds();
    setSound(enabled);
  }

  return (
    <div id="top">
      <SiteHeader sound={sound} toggleSound={toggleSound} />
      <main className="mx-auto max-w-360 px-4 sm:px-8 lg:px-12">
        <section aria-labelledby="hero-title" className="py-7 sm:py-10 lg:py-12">
          <div className="mb-6 grid items-end gap-4 lg:mb-8 lg:grid-cols-[1fr_17rem] xl:grid-cols-[1fr_21rem]">
            <h1 id="hero-title" className="max-w-245 text-[clamp(2.15rem,5.7vw,5.4rem)] leading-[.98] tracking-[-.036em] text-balance uppercase">
              See your move<br className="hidden lg:block" /> before you <span className="whitespace-nowrap">book it.</span>
            </h1>
            <div>
              <p className="max-w-xs text-base leading-snug font-semibold sm:text-lg">Pack the truck and see what your move costs as you go.</p>
              <p className="mt-2 text-xs font-bold tracking-[.14em] text-muted-foreground uppercase">Interactive demo</p>
            </div>
          </div>

          <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0 border border-foreground bg-card" {...drag.handlers}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-border px-3 py-2.5 sm:px-5">
                <p className="font-sans text-sm font-extrabold">Pack your truck</p>
                <Presets state={state} />
              </div>
              <div ref={stage} className="relative isolate bg-secondary px-1 pt-4 sm:px-4 sm:pt-5">
                <div className="flex items-center justify-between gap-2 px-2 text-[0.65rem] font-extrabold tracking-widest uppercase sm:px-0 sm:text-xs">
                  <span>{state.truck.label}</span>
                  <span>{state.load.length} {state.load.length === 1 ? 'piece' : 'pieces'} packed</span>
                </div>
                <Truck {...state} space={drag.space} preview={drag.preview} onSelect={state.select}
                  onKey={keyPress} onGrab={drag.start} />
                {drag.preview && (
                  <span className="pointer-events-none absolute right-2 bottom-2 rounded-sm bg-foreground px-2 py-1 text-xs font-bold text-background">
                    {drag.preview.column === null ? 'Drop inside the cargo bay' : drag.preview.landing === null ? "Won't fit here" : 'Release to place'}
                  </span>
                )}
              </div>
              <LoadControls state={state} remove={remove} />
              <ItemTray add={state.add} grab={drag.start} first={trayFirst} />
              {drag.preview && <DragPreview preview={drag.preview} />}
              <div className="flex min-h-10 items-center justify-between gap-2 border-t border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground sm:px-5">
                <output>
                  {state.notice}
                  <span className="sr-only"> {state.load.length} {state.load.length === 1 ? 'piece' : 'pieces'} packed. {state.truck.label}. {state.quote ? `Total ${money(state.quote.total)}.` : 'No price yet.'}</span>
                </output>
                {state.canUndo && <Button variant="outline" size="sm" onClick={state.undo}>Undo</Button>}
              </div>
            </div>
            <QuotePanel quote={state.quote} trip={state.trip} setTrip={state.setTrip} />
          </div>
        </section>
        <MovingDay schedule={schedule(state.load, state.trip)} />
        <Worries />
        <Booking quote={state.quote} pieces={state.load.length} section={booking} />
      </main>
      <SiteFooter />
      <MobileTotal quote={state.quote} booking={booking} />
    </div>
  );
}
