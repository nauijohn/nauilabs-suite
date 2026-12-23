import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { usePour } from '#hooks/use-pour';
import type { PourStore } from '#lib/pour';
import { TASTES } from '#lib/copy';
import { play, startPour, stopPour } from '#lib/sound';
import { taste } from '#lib/shot';
import { ShotPanel } from './shot-panel';
import { Result } from './result';
export function Hero({
  pour: providedPour,
  recipe,
}: {
  pour?: PourStore;
  recipe?: number | null;
}) {
  const { state, pour, pullWith } = usePour(providedPour);
  const buttonRef = useRef<HTMLButtonElement>(null);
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
      className={`pointer-events-none relative isolate min-h-[850px] overflow-hidden sm:min-h-[900px] ${state.dawned ? 'text-coffee' : 'text-cream'}`}
    >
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
        <div className="pointer-events-auto mt-auto pt-96 md:pt-16">
          {recipe && state.phase !== 'done' && (
            <p className="mb-3 max-w-md rounded-md bg-paper px-5 py-3 font-semibold text-coffee">
              Take the glass at {recipe} g
            </p>
          )}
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
