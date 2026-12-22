import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { nearestBuilding } from '../city/find';
import { loadCity, type LoadedCity } from '../city/load';
import { summary } from '../city/summary';
import type { CameraView } from '../scene/camera';
import { PALETTE_VARIABLES } from './palette';
import { Timeline } from './Timeline';
import { BuildingCard } from './BuildingCard';
import { type Moment, MOMENTS } from './moment-list';
import { MomentNote, Moments } from './Moments';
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

  // A moment: a year and a view chosen together, with a sentence and a picture.
  const [moment, setMoment] = useState<Moment | null>(null);
  /** The view the scene was last asked to fly to. A fresh object each time, so asking for the same place twice flies twice. */
  const [view, setView] = useState<CameraView | null>(null);
  const choose = useCallback(
    (chosen: Moment) => {
      timeline.seek(chosen.year);
      setMoment(chosen);
      setView({ ...chosen.view });
    },
    [timeline],
  );
  const closeMoment = useCallback(() => setMoment(null), []);
  // A moment belongs to its year: when the year moves on, by hand or by play, it is put away.
  useEffect(() => {
    if (!moment) return;
    return timeline.subscribe(() => {
      if (timeline.getState().year !== moment.year) setMoment(null);
    });
  }, [timeline, moment]);

  /** The building being pointed at, by id. */
  const [pointed, setPointed] = useState<number | null>(null);
  /** The building the moment on show is about, once the city is here to find it in. */
  const featured = useMemo(() => {
    const landmark = moment?.landmark === undefined ? undefined : summary.landmarks[moment.landmark];
    return city && landmark ? nearestBuilding(city.index, landmark.x, landmark.y) : null;
  }, [city, moment]);
  // Pointing wins while it lasts; the moment's building comes back afterwards.
  const shown = pointed ?? featured;
  const card = city && shown !== null ? cardFor(city.index, shown) : null;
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
                view={view}
                onPoint={setPointed}
                highlight={shown}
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

      <div className="rail">
        <header className="masthead">
          <h1>Strata</h1>
          <p className="place">
            Manhattan, {summary.firstYear} to today
          </p>
          <p className="claim">{WHAT_THIS_SHOWS}</p>
        </header>
        <MomentNote moment={moment} onClose={closeMoment} />
      </div>

      <div className="plate">
        <Timeline timeline={timeline} summary={summary} />
        <Moments moments={MOMENTS} active={moment?.id ?? null} lastYear={summary.lastYear} onChoose={choose} />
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
