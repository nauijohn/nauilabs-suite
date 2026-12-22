import { useRef, useState } from 'react';
import { Booking } from '#components/booking';
import { MobileTotal } from '#components/mobile-total';
import { MovingDay } from '#components/moving-day';
import { SiteFooter } from '#components/site-footer';
import { SiteHeader } from '#components/site-header';
import { Worries } from '#components/worries';
import { schedule } from '#lib/quote';
import { PackingBoard } from '#components/packing-board';
import { QuotePanel } from '#components/quote-panel';
import { useLoad } from '#hooks/use-load';
import { createSounds, type Sound } from '#lib/sound';

export function App() {
  const [sound, setSound] = useState(false);
  const audio = useRef<ReturnType<typeof createSounds> | null>(null);
  const state = useLoad((effect: Sound) => {
    if (sound) audio.current?.(effect);
  });
  const booking = useRef<HTMLElement>(null);

  function toggleSound(enabled: boolean) {
    if (enabled) audio.current ??= createSounds();
    setSound(enabled);
  }

  return (
    <div id="top">
      <SiteHeader sound={sound} toggleSound={toggleSound} />
      <main className="mx-auto max-w-360 px-4 sm:px-8 lg:px-12">
        <section aria-labelledby="hero-title" className="py-6 sm:py-9 lg:py-10">
          <div className="mb-6 grid items-end gap-4 lg:mb-8 lg:grid-cols-[1fr_17rem] xl:grid-cols-[1fr_21rem]">
            <h1
              id="hero-title"
              className="max-w-245 text-[clamp(1.8rem,8.2vw,2.25rem)] sm:text-[clamp(2.8rem,5.7vw,5.4rem)] leading-[.98] tracking-[-.036em] text-balance uppercase"
            >
              See your move
              <br className="sm:hidden lg:block" /> before you{' '}
              <span className="whitespace-nowrap">book it.</span>
            </h1>
            <div>
              <p className="max-w-xs text-base leading-snug font-semibold sm:text-lg">
                Pack the truck and see what your move costs as you go.
              </p>
              <p className="mt-2 text-xs font-bold tracking-[.14em] text-muted-foreground uppercase">
                Interactive demo
              </p>
            </div>
          </div>

          <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
            <PackingBoard state={state} />
            <QuotePanel
              quote={state.quote}
              trip={state.trip}
              setTrip={state.setTrip}
            />
          </div>
        </section>
        <MovingDay schedule={schedule(state.load, state.trip)} />
        <Worries />
        <Booking
          quote={state.quote}
          pieces={state.load.length}
          section={booking}
        />
      </main>
      <SiteFooter />
      <MobileTotal quote={state.quote} booking={booking} />
    </div>
  );
}
