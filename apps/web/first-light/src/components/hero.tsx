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
      data-view="hero"
      className={`pointer-events-none relative isolate ${state.dawned ? 'text-coffee' : 'text-cream'}`}
    >
      <div className="relative z-10 mx-auto flex min-h-(--hero-height) max-w-[1440px] flex-col px-5 pt-[4.25rem] pb-3 sm:px-12 lg:justify-between lg:pt-44 lg:pb-8">
        <div
          className={`${state.phase === 'pouring' ? 'pointer-events-none opacity-0' : 'opacity-100'} transition-opacity duration-500 max-lg:[@media(max-height:700px)]:transition-none motion-reduce:transition-none`}
        >
          {state.phase === 'done' && state.last ? (
            <Result state={state} />
          ) : (
            <>
              <h1 className="max-w-md text-[clamp(2rem,10vw,2.75rem)] leading-[1.05] lg:max-w-[55%] lg:text-[clamp(3.75rem,6.1vw,88px)]">
                Pull the first good thing of the day.
              </h1>
              <p className="mt-3 max-w-md text-base leading-snug lg:mt-6 lg:text-lg lg:leading-relaxed">
                Pick a grind, pull the lever down and let go. Take the glass
                when it looks right.
              </p>
            </>
          )}
        </div>
        <div className="mt-auto lg:pt-16">
          <ShotPanel
            recipe={recipe}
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
