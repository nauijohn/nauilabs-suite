import { useEffect, useRef } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { Slider } from '@nauilabs/ui/components/slider';
import { grindName } from '#lib/copy';
import { play } from '#lib/sound';
import { shownPressure, type PourStore } from '#lib/pour';
import type { PourState } from '#lib/pour';

interface Props {
  state: PourState;
  pour: PourStore;
  pullWith(strength: 'gentle' | 'full'): void;
  onReset(): void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}

export function ShotPanel({
  state,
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
      className="w-full max-w-md rounded-md bg-paper p-5 text-coffee shadow-xl sm:p-6"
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
        className="my-4 min-h-11"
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
      <div className="mb-5 flex items-center justify-between gap-3">
        <fieldset className="flex gap-2" aria-label="Pull strength">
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
      </div>
      {(state.phase === 'pouring' || state.phase === 'done') && (
        <div className="mb-4 flex justify-between text-sm font-semibold">
          <span>{state.grams.toFixed(1)} g</span>
          <span>{shownPressure(state).toFixed(1)} bar</span>
        </div>
      )}
      {state.phase === 'pouring' ? (
        <Button
          className="min-h-12 w-full text-base"
          onClick={() => pour.take()}
        >
          Take the glass
        </Button>
      ) : state.phase === 'done' ? (
        <Button
          ref={buttonRef}
          className="min-h-12 w-full text-base"
          onClick={onReset}
        >
          Pull another
        </Button>
      ) : (
        <Button
          id="pull-lever"
          ref={buttonRef}
          className="min-h-12 w-full text-base"
          disabled={state.phase === 'pulling'}
          onClick={() => pullWith('full')}
        >
          Pull the lever
        </Button>
      )}
    </section>
  );
}
