import { PauseIcon, PlayIcon } from 'lucide-react';
import { type KeyboardEvent, useId, useMemo } from 'react';

import { builtBy, decadeBars, type Summary } from '../city/summary';
import { ERAS } from '../city/years';
import type { Timeline as TimelineStore } from './timeline-store';
import { useTimelineMode, useTimelineYear } from './useTimeline';

const count = new Intl.NumberFormat('en-US');
/** Years marked under the chart. */
const TICKS = [1750, 1800, 1850, 1900, 1950, 2000];
/** What each key does to the year. Page Up and Page Down move a decade. */
const KEY_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowUp: 1,
  ArrowLeft: -1,
  ArrowDown: -1,
  PageUp: 10,
  PageDown: -10,
};

/**
 * The year on show and the controls that change it: a play button, and a
 * slider laid over a chart of how many of today's buildings each decade
 * added. The chart fills with colour up to the year, so it is a picture of
 * the slider's position as well as of the data.
 *
 * The bars use a square-root scale: on a straight one the 1900s would leave
 * the first hundred and fifty years too thin to see.
 */
export function Timeline({ timeline, summary }: { timeline: TimelineStore; summary: Summary }) {
  const year = useTimelineYear(timeline);
  const moving = useTimelineMode(timeline) !== 'idle';
  const id = useId();
  const bars = useMemo(() => decadeBars(summary), [summary]);
  const tallest = Math.max(...bars.map((bar) => bar.count), 1);
  const span = summary.lastYear - summary.firstYear;
  /** A year as a share of the chart's width, 0 to 100. */
  const across = (value: number) => ((Math.min(Math.max(value, summary.firstYear), summary.lastYear) - summary.firstYear) / span) * 100;
  const built = `${count.format(builtBy(summary, year))} of ${count.format(summary.total)} buildings`;

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = KEY_STEPS[event.key];
    if (step !== undefined) timeline.step(step);
    else if (event.key === 'Home') timeline.seek(summary.firstYear);
    else if (event.key === 'End') timeline.seek(summary.lastYear);
    else return;
    // The browser's own steps differ (Page Up is a tenth of the range): ours replace them.
    event.preventDefault();
  };

  return (
    <section className="timeline" aria-label="Timeline">
      <div className="readout">
        <output className="year" htmlFor={id}>
          {year}
        </output>
        <p className="built">{built}</p>
      </div>

      <button
        type="button"
        className="play"
        aria-label={moving ? 'Pause' : 'Play'}
        onClick={() => (moving ? timeline.pause() : timeline.play())}
      >
        {moving ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
      </button>

      <div className="core">
        <ul className="legend">
          {ERAS.map((era) => (
            <li key={era.id}>
              <span className="swatch" style={{ background: `var(--era-${era.id})` }} />
              {era.label}
            </li>
          ))}
        </ul>

        <div className="chart">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {bars.map((bar) => {
              const left = across(bar.decade);
              const width = across(bar.decade + 10) - left;
              // Never thinner than a hairline when the decade has any buildings at all.
              const height = bar.count === 0 ? 0 : Math.max(Math.sqrt(bar.count / tallest) * 100, 3);
              // The part of the bar the year has reached is filled; the rest is an outline of what is to come.
              const reached = Math.min(Math.max(across(year + 1) - left, 0), width);
              return (
                <g key={bar.decade} data-decade={bar.decade} data-built={bar.decade <= year}>
                  <rect className="bar-ahead" x={left} y={100 - height} width={width} height={height} />
                  <rect x={left} y={100 - height} width={reached} height={height} fill={`var(--era-${bar.era})`} />
                </g>
              );
            })}
          </svg>
          <input
            id={id}
            type="range"
            aria-label="Year"
            aria-valuetext={`${year}, ${built}`}
            min={summary.firstYear}
            max={summary.lastYear}
            step={1}
            value={year}
            onChange={(event) => timeline.seek(Number(event.target.value))}
            onKeyDown={onKeyDown}
          />
        </div>

        <div className="ticks" aria-hidden="true">
          {TICKS.filter((tick) => tick > summary.firstYear && tick < summary.lastYear).map((tick) => (
            <span key={tick} style={{ left: `${across(tick)}%` }}>
              {tick}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
