import { useEffect, useRef } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { Slider } from '@nauilabs/ui/components/slider';
import { grindName } from '#lib/copy';
import { play } from '#lib/sound';
import { shownPressure, type PourStore } from '#lib/pour';
import type { PourState } from '#lib/pour';

interface Props {
  state: PourState;
  recipe?: number | null;
  pour: PourStore;
  pullWith(strength: 'gentle' | 'full'): void;
  onReset(): void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

export function ShotPanel({
  state,
  recipe,
  pour,
  pullWith,
  onReset,
  buttonRef,
}: Props) {
  const disabled = state.phase === 'pulling' || state.phase === 'pouring';
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    panelRef.current
      ?.querySelectorAll('input[type="range"]')
      .forEach((input) => input.setAttribute('aria-label', 'Grind'));
  }, []);
  return (
    <section
      ref={panelRef}
      aria-label="Make your coffee"
      className="pointer-events-auto w-full max-w-md rounded-md bg-paper p-3 text-coffee shadow-xl lg:p-6"
    >
      <div className="mb-2 grid grid-cols-[auto_1fr] items-center gap-x-2 lg:mb-4 lg:block">
        <div
          className={
            state.phase === 'done' ? 'col-span-2 hidden lg:block' : 'col-span-2'
          }
        >
          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold">Grind</span>
            <span className="text-sm font-semibold">
              {grindName(state.grind)} · {state.grind}
            </span>
          </div>
          <Slider
            id="grind"
            aria-label="Grind"
            className="[&>div]:min-h-11 lg:my-4"
            min={1}
            max={11}
            step={1}
            value={state.grind}
            disabled={disabled}
            onValueChange={(value) =>
              pour.setGrind(Array.isArray(value) ? value[0] : value)
            }
            onValueCommitted={() => play('grind')}
          />
        </div>
        <fieldset
          className={
            state.phase === 'done'
              ? 'hidden gap-2 lg:mb-5 lg:flex'
              : 'flex gap-2 lg:mb-5'
          }
          aria-label="Pull strength"
        >
          <Button
            type="button"
            variant={state.pull === 0.25 ? 'secondary' : 'outline'}
            className="min-h-11"
            disabled={disabled}
            onClick={() => pullWith('gentle')}
          >
            Gentle
          </Button>
          <Button
            type="button"
            variant={
              state.pull === 1 || state.phase === 'ready'
                ? 'secondary'
                : 'outline'
            }
            className="min-h-11"
            disabled={disabled}
            onClick={() => pullWith('full')}
          >
            Full
          </Button>
        </fieldset>
        {(state.phase === 'pouring' || state.phase === 'done') && (
          <div
            className={`flex gap-x-2 text-sm font-semibold lg:justify-between ${state.phase === 'done' ? 'col-span-2 justify-between' : 'justify-end'}`}
          >
            <span className="whitespace-nowrap">
              {state.grams.toFixed(1)} g
            </span>
            <span className="whitespace-nowrap">
              {shownPressure(state).toFixed(1)} bar
            </span>
          </div>
        )}
      </div>
      {recipe && state.phase !== 'done' && (
        <p className="mb-2 text-sm font-semibold">
          Take the glass at {recipe} g
        </p>
      )}
      <Button
        id="pull-lever"
        ref={buttonRef}
        className="min-h-12 w-full text-base"
        aria-disabled={state.phase === 'pulling' || undefined}
        onClick={() => {
          if (state.phase === 'pouring') pour.take();
          else if (state.phase === 'done') onReset();
          else if (state.phase === 'ready') pullWith('full');
        }}
      >
        {state.phase === 'pouring'
          ? 'Take the glass'
          : state.phase === 'done'
            ? 'Pull another'
            : 'Pull the lever'}
      </Button>
    </section>
  );
}
