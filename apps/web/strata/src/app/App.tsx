import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { loadCity, type LoadedCity } from '../city/load';
import { summary } from '../city/summary';
import { PALETTE_VARIABLES } from './palette';
import { Timeline } from './Timeline';
import { BuildingCard } from './BuildingCard';
import { createTimeline } from './timeline-store';
import { useReducedMotion } from './useReducedMotion';
import { useTimelineClock, useTimelineMode } from './useTimeline';
import { supportsWebGL } from './webgl';
import { cardFor } from './wording';

/** The 3D scene and three.js with it, fetched only by a browser that can draw it. */
const CityScene = lazy(() => import('../scene/CityScene'));

/** What the model is, said before anything else: it is not the city as it once looked. */
export const WHAT_THIS_SHOWS = 'Buildings standing today, by the year they were built.';

type Loading = { state: 'loading' } | { state: 'ready'; city: LoadedCity } | { state: 'failed' };

export function App() {
  const timeline = useMemo(
    () => createTimeline({ firstYear: summary.firstYear, lastYear: summary.lastYear, start: summary.lastYear }),
    [],
  );
  useTimelineClock(timeline);
  const reducedMotion = useReducedMotion();
  // Asked once: the answer doesn't change, and asking makes a canvas.
  const [webgl] = useState(supportsWebGL);
  const [lost, setLost] = useState(false);
  const fail = useCallback(() => setLost(true), []);
  const ignore = useCallback(() => {}, []);

  const [loading, setLoading] = useState<Loading>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadCity({ mesh: webgl }).then(
      (city) => current && setLoading({ state: 'ready', city }),
      () => current && setLoading({ state: 'failed' }),
    );
    return () => {
      current = false;
    };
  }, [webgl, attempt]);
  const retry = () => {
    setLoading({ state: 'loading' });
    setAttempt((count) => count + 1);
  };

  // The arrival: once the city has been drawn it grows by itself, one time, unless less motion was asked for.
  const arrived = useRef(false);
  const arrive = useCallback(() => {
    if (arrived.current) return;
    arrived.current = true;
    if (!reducedMotion) timeline.startIntro();
  }, [timeline, reducedMotion]);
  // Whoever touches the page during the arrival takes over from it.
  const arriving = useTimelineMode(timeline) === 'intro';
  useEffect(() => {
    if (!arriving) return;
    const takeOver = () => timeline.pause();
    const inputs = ['pointerdown', 'keydown', 'wheel'] as const;
    for (const input of inputs) window.addEventListener(input, takeOver, { passive: true });
    return () => {
      for (const input of inputs) window.removeEventListener(input, takeOver);
    };
  }, [timeline, arriving]);

  const city = loading.state === 'ready' ? loading.city : null;
  /** The building being pointed at, by id. */
  const [pointed, setPointed] = useState<number | null>(null);
  const card = city && pointed !== null ? cardFor(city.index, pointed) : null;
  return (
    <main className="page" style={PALETTE_VARIABLES}>
      <div className="stage" aria-busy={loading.state === 'loading'}>
        {loading.state === 'loading' && <p className="stage-note">Loading the city…</p>}
        {loading.state === 'failed' && (
          <div role="alert" className="stage-note">
            <p>The city didn’t load. The timeline below still works.</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}
        {city?.mesh && webgl && !lost && (
          <SceneBoundary fallback={null}>
            <Suspense fallback={<p className="stage-note">Loading the city…</p>}>
              <CityScene
                mesh={city.mesh}
                index={city.index}
                timeline={timeline}
                reducedMotion={reducedMotion}
                view={null}
                onPoint={setPointed}
                highlight={pointed}
                onSlow={ignore}
                onFail={fail}
                onReady={arrive}
                pixelRatio={Math.min(window.devicePixelRatio || 1, 2)}
              />
            </Suspense>
          </SceneBoundary>
        )}
      </div>

      <BuildingCard card={card} />

      <header className="masthead">
        <h1>Strata</h1>
        <p className="place">
          Manhattan, {summary.firstYear} to today
        </p>
        <p className="claim">{WHAT_THIS_SHOWS}</p>
      </header>

      <div className="plate">
        <Timeline timeline={timeline} summary={summary} />
      </div>
    </main>
  );
}

/**
 * Catches a 3D scene that throws (its code won't download, the renderer can't
 * start) and shows the fallback instead. A lost graphics context throws
 * nothing; the scene reports that through `onFail`.
 */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
