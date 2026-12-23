import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { usePour } from '#hooks/use-pour';
import type { PourStore } from '#lib/pour';
import { TASTES } from '#lib/copy';
import { daylight } from '#lib/pour';
import { play, startPour, stopPour } from '#lib/sound';
import { taste } from '#lib/shot';
import { ShotPanel } from './shot-panel';
import { Result } from './result';
import { StageSlot } from './stage-slot';

export function Hero({ pour: providedPour }: { pour?: PourStore }) {
  const { state, pour, pullWith } = usePour(providedPour);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dayRef = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      pour.subscribe(() => {
        if (dayRef.current)
          dayRef.current.style.opacity = String(daylight(pour.getState()));
      }),
    [pour],
  );
  const reset = () => {
    flushSync(() => pour.reset());
    buttonRef.current?.focus();
  };
  useEffect(() => () => pour.cancel(), [pour]);
  useEffect(() => {
    if (state.phase === 'pouring') startPour();
    if (state.phase === 'done') {
      stopPour();
      play('steam');
    }
    return stopPour;
  }, [state.phase]);
  return (
    <section
      id="make"
      className="relative isolate min-h-[850px] overflow-hidden bg-dawn-deep text-cream sm:min-h-[900px]"
    >
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-dawn-deep via-dawn-mid to-dawn-horizon" />
      <div
        ref={dayRef}
        className="absolute inset-0 -z-10 bg-gradient-to-b from-day-high via-day-mid to-day-horizon opacity-0"
      />
      <div className="absolute inset-y-0 right-0 -z-0 w-full md:w-[62%]">
        <StageSlot pour={pour} />
      </div>
      <div className="relative z-10 mx-auto flex min-h-[850px] max-w-[1440px] flex-col px-5 pb-8 pt-36 sm:px-12 sm:pt-40 md:min-h-[900px] md:justify-between md:pt-44">
        <div
          className={`${state.phase === 'pouring' ? 'pointer-events-none opacity-0' : 'opacity-100'} transition-opacity duration-500 motion-reduce:transition-none`}
        >
          {state.phase === 'done' && state.last ? (
            <Result state={state} />
          ) : (
            <>
              <h1 className="max-w-3xl text-5xl leading-[1.08] sm:text-7xl lg:text-[88px]">
                Pull the first good thing of the day.
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed">
                Pick a grind, pull the lever down and let go. Take the glass
                when it looks right.
              </p>
            </>
          )}
        </div>
        <div className="mt-auto pt-96 md:pt-16">
          <ShotPanel
            state={state}
            pour={pour}
            pullWith={pullWith}
            onReset={reset}
            buttonRef={buttonRef}
          />
        </div>
      </div>
      <output className="sr-only" aria-live="polite" aria-atomic="true">
        {state.phase === 'pouring'
          ? 'Pouring'
          : state.phase === 'done' && state.last
            ? TASTES[taste(state.last)].headline
            : state.phase === 'pulling'
              ? 'Pulling'
              : ''}
      </output>
    </section>
  );
}
