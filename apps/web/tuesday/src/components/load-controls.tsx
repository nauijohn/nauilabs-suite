import { Button } from '@nauilabs/ui/components/button';
import {
  NativeSelect,
  NativeSelectOption,
} from '@nauilabs/ui/components/native-select';
import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import { ITEMS, PRESETS, type PresetId } from '#lib/items';
import type { useLoad } from '#hooks/use-load';

type State = ReturnType<typeof useLoad>;

export function Presets({ state }: { state: State }) {
  return (
    <fieldset
      className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2"
      aria-label="Sample loads"
    >
      {(
        Object.entries(PRESETS) as [PresetId, (typeof PRESETS)[PresetId]][]
      ).map(([id, { label }]) => (
        <Button
          key={id}
          variant={state.preset === id ? 'default' : 'outline'}
          aria-pressed={state.preset === id}
          onClick={() => state.applyPreset(id)}
          className="h-9 border-border px-2.5 font-bold sm:px-3"
        >
          {label}
        </Button>
      ))}
      <Button
        variant="ghost"
        onClick={state.clear}
        className="h-9 px-2 text-muted-foreground"
      >
        Clear
      </Button>
    </fieldset>
  );
}

export function LoadControls({
  state,
  remove,
}: {
  state: State;
  remove: (key: string) => void;
}) {
  const key = state.selectedKey;
  const occurrences = new Map<string, number>();

  return (
    <div className="flex min-h-13 flex-wrap items-center justify-between gap-1.5 border-t border-border bg-secondary px-3 py-1.5 sm:px-5">
      <fieldset
        className="flex min-w-0 flex-wrap items-center gap-1.5"
        aria-label="Edit packed item"
      >
        <NativeSelect
          aria-label="Select packed item"
          value={key ?? ''}
          disabled={!state.load.length}
          className="max-w-full min-w-33 bg-background"
          onChange={(event) => state.select(event.currentTarget.value || null)}
        >
          <NativeSelectOption value="">Select a piece</NativeSelectOption>
          {state.load.map(({ key, item }) => {
            const label = ITEMS[item].label;
            const count = (occurrences.get(label) ?? 0) + 1;
            occurrences.set(label, count);
            return (
              <NativeSelectOption value={key} key={key}>
                {label} {count}
              </NativeSelectOption>
            );
          })}
        </NativeSelect>
        {key && (
          <>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move left"
              onClick={() => state.nudge(key, -1)}
            >
              <ArrowLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move right"
              onClick={() => state.nudge(key, 1)}
            >
              <ArrowRight />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Remove"
              onClick={() => remove(key)}
            >
              <Trash2 />
            </Button>
          </>
        )}
      </fieldset>
      {!key && state.load.length > 0 && (
        <p className="hidden text-xs text-muted-foreground sm:block">
          Select a piece to move or remove it
        </p>
      )}
    </div>
  );
}
