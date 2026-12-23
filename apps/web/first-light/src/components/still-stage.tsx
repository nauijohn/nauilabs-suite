import type { PourState } from '#lib/pour';

export function StillStage({ state }: { state: PourState }) {
  const height = Math.min(42, (state.grams / 60) * 42);
  return (
    <div className="relative size-full" aria-hidden="true">
      <img
        className="size-full object-cover object-center"
        src={state.dawned ? '/stills/day.jpg' : '/stills/dawn.jpg'}
        alt=""
      />
      <svg
        className="absolute bottom-[9%] left-[57%] w-[16%] max-w-28"
        viewBox="0 0 100 120"
      >
        <path
          d="M12 10h76l-8 100H20Z"
          fill="#fffaf0"
          fillOpacity=".18"
          stroke="#fff1d6"
          strokeWidth="3"
        />
        <path d={`M20 ${110 - height}h60l-2 ${height}H22Z`} fill="#6a2d12" />
        {height > 0 && (
          <path d={`M20 ${110 - height}h60v4H20Z`} fill="#d69a50" />
        )}
      </svg>
    </div>
  );
}
