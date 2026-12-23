import { advice, TASTES } from '#lib/copy';
import type { PourState } from '#lib/pour';
import { extraction, gramsPerSecond, PLAYBACK, taste } from '#lib/shot';

export function Result({ state }: { state: PourState }) {
  if (!state.last) return null;
  const kind = taste(state.last);
  const percent = extraction(state.last);
  const seconds = state.last.grams / gramsPerSecond(state.last);
  return (
    <div className="max-w-xl text-coffee">
      <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em]">
        Your morning, in a glass
      </p>
      <h2 className="text-5xl leading-tight sm:text-6xl">
        {TASTES[kind].headline}
      </h2>
      <p className="mt-4 text-lg">{TASTES[kind].explanation}</p>
      <p className="mt-5 text-xl font-semibold">
        {Math.round(percent)}% extraction · {kind}
      </p>
      <p className="mt-2">{advice(state.last)}</p>
      <p className="mt-4 text-sm font-semibold">
        Grind {state.last.grind} · {state.last.grams.toFixed(1)} g ·{' '}
        {seconds.toFixed(1)} real seconds{' '}
        <span className="font-normal">(shown at {PLAYBACK}× speed)</span>
      </p>
      {state.previous && (
        <p className="mt-3 text-sm">
          Last time: {Math.round(extraction(state.previous))}%,{' '}
          {taste(state.previous)}.
        </p>
      )}
    </div>
  );
}
