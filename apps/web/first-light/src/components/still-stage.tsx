import { sceneDaylight, type PourState } from '#lib/pour';
import { MAX_GRAMS } from '#lib/shot';
import type { ViewName } from '../stage/camera';

export function StillStage({
  state,
  view,
  reducedMotion,
}: {
  state: PourState;
  view: ViewName;
  reducedMotion: boolean;
}) {
  const light = sceneDaylight(state, reducedMotion);
  const fill = state.grams / MAX_GRAMS;
  // Projected from the hero camera into the 1600 × 1000 still.
  const surface = 727 - fill * 28;
  const streams = state.phase === 'pouring' && !reducedMotion;
  return (
    <div
      className={`pointer-events-none absolute top-0 left-1/2 aspect-[8/5] h-full -translate-x-1/2 [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)] ${view === 'hero' ? 'lg:left-[70%]' : 'lg:left-[32%]'}`}
    >
      <img
        className="size-full"
        src="/stills/dawn.jpg"
        width="1600"
        height="1000"
        alt=""
      />
      <svg className="absolute inset-0 size-full" viewBox="0 0 1600 1000">
        {light > 0 && (
          <image
            href="/stills/day.jpg"
            width="1600"
            height="1000"
            opacity={light}
          />
        )}
        {streams && (
          <path
            d={`M724.7 661.3L725 ${surface - 4}M775 668L775.1 ${surface + 4}`}
            fill="none"
            stroke="#bb713c"
            strokeWidth="4"
          />
        )}
        {fill > 0 && (
          <>
            <path
              d={`M714 ${surface}L715 730Q750 748 785 730L786 ${surface}Z`}
              fill="#512710"
            />
            <ellipse cx="750" cy={surface} rx="36" ry="8" fill="#b97937" />
          </>
        )}
        <path
          d="M702 670L710 735C711 748 789 748 790 735L798 670"
          fill="#fffaf0"
          fillOpacity=".12"
          stroke="#fffaf0"
          strokeOpacity=".55"
          strokeWidth="2"
        />
        <ellipse
          cx="750"
          cy="670"
          rx="48"
          ry="10"
          fill="none"
          stroke="#fffaf0"
          strokeOpacity=".55"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
