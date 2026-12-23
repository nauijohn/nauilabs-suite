import { advice, TASTES } from '#lib/copy';
import type { PourState } from '#lib/pour';
import { extraction, gramsPerSecond, PLAYBACK, SWEET, taste } from '#lib/shot';

export function Result({ state }: { state: PourState }) {
  if (!state.last) return null;
  const kind = taste(state.last);
  const percent = extraction(state.last);
  const marker = Math.max(3, percent * 10);
  const seconds = state.last.grams / gramsPerSecond(state.last);
  return (
    <div className="max-w-xl text-coffee">
      <h2 className="text-3xl leading-tight lg:text-6xl">
        {TASTES[kind].headline}
      </h2>
      <p className="mt-1 text-sm lg:mt-4 lg:text-lg">
        {TASTES[kind].explanation}
      </p>
      <p className="mt-2 text-base font-semibold lg:mt-5 lg:text-xl">
        {Math.round(percent)}% extraction · {kind}
      </p>
      <div className="mt-2 max-w-sm">
        <svg
          viewBox="0 0 300 18"
          preserveAspectRatio="none"
          className="h-[18px] w-full"
          role="img"
          aria-label={`Extraction scale. ${Math.round(percent)} percent. Sour below ${SWEET.low} percent, balanced from ${SWEET.low} to ${SWEET.high} percent, bitter above ${SWEET.high} percent.`}
        >
          <rect y="4" width="300" height="10" rx="3" fill="#5a2d18" />
          <rect
            y="4"
            width={SWEET.low * 10 + 3}
            height="10"
            rx="3"
            fill="#d6c24a"
          />
          <rect
            x={SWEET.low * 10}
            y="4"
            width={(SWEET.high - SWEET.low) * 10}
            height="10"
            fill="#7a9a3a"
          />
          <rect
            x=".5"
            y="4.5"
            width="299"
            height="9"
            rx="3"
            fill="none"
            stroke="#6a5236"
          />
          <line
            x1={marker}
            x2={marker}
            y1="1"
            y2="17"
            stroke="#fffaf0"
            strokeWidth="7"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={marker}
            x2={marker}
            y1="1"
            y2="17"
            stroke="#2a1709"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div
          className="relative flex justify-between text-xs"
          aria-hidden="true"
        >
          <span>Sour</span>
          <span className="absolute left-2/3 -translate-x-1/2">Balanced</span>
          <span>Bitter</span>
        </div>
      </div>
      <p className="mt-1 text-sm lg:mt-3 lg:text-base">{advice(state.last)}</p>
      <p className="mt-2 text-xs font-semibold lg:mt-4 lg:text-sm">
        Grind {state.last.grind} · {state.last.grams.toFixed(1)} g ·{' '}
        {seconds.toFixed(1)} real seconds{' '}
        <span className="font-normal">(shown at {PLAYBACK}× speed)</span>
      </p>
      {state.previous && (
        <p className="mt-1 text-xs lg:mt-3 lg:text-sm">
          Last time: {Math.round(extraction(state.previous))}%,{' '}
          {taste(state.previous)}.
        </p>
      )}
    </div>
  );
}
