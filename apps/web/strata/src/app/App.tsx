import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { nearestBuilding } from '../city/find';
import { loadCity, type LoadedCity } from '../city/load';
import { summary } from '../city/summary';
import { FlatMap } from '../flat/FlatMap';
import type { CameraView } from '../scene/camera';
import { AboutData } from './AboutData';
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

/** What the page says when it shows the flat map, by the reason for it. */
const FLAT_REASONS = {
  unsupported: 'This browser can’t draw the city in 3D, so here it is from above.',
  failed: 'The 3D city stopped working here, so here it is from above.',
  slow: 'The 3D city was drawing slowly on this device, so here it is from above.',
  asked: 'The city from above.',
} as const;

/** How the 3D scene is getting on. */
type Drawing = {
  /** It threw, lost its graphics context, or could not build its shaders. There is no way back from that. */
  failed: boolean;
  /** How many times it has said it is drawing slowly. Once: draw fewer pixels. Twice: the flat map. */
  slowness: number;
  /** "Try 3D" was pressed: the person has chosen 3D, however slowly it draws. */
  insist: boolean;
  askedFlat: boolean;
};

/** Whether the page is trying to show the 3D city, as far as it is the page's choice. */
const wants3d = (is: Drawing) => is.insist || (!is.askedFlat && is.slowness < 2);

function nextDrawing(state: Drawing, event: 'fail' | 'slow' | 'insist'): Drawing {
  switch (event) {
    case 'slow':
      return state.insist ? state : { ...state, slowness: state.slowness + 1 };
    case 'fail':
      // Taking a scene down throws its graphics context away, which arrives here as a failure. Only a scene the page still wants can fail it.
      return wants3d(state) ? { ...state, failed: true } : state;
    case 'insist':
      return { ...state, insist: true };
  }
}

/** Why the flat map should show, or null for the 3D city. What cannot be helped comes first. */
function flatReason(webgl: boolean, is: Drawing): keyof typeof FLAT_REASONS | null {
  if (!webgl) return 'unsupported';
  if (is.failed) return 'failed';
  if (wants3d(is)) return null;
  return is.askedFlat ? 'asked' : 'slow';
}

/** Whether this is the start of a press on the timeline's play button: a pointer going down on it, or Enter or the space bar while it has focus. */
function pressesPlayButton(event: Event): boolean {
  if (!(event.target instanceof Element) || !event.target.closest('.play')) return false;
  return event.type === 'pointerdown' || (event instanceof KeyboardEvent && (event.key === ' ' || event.key === 'Enter'));
}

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
  // How the 3D scene is getting on: whether it failed, how often it said it was slow, and whether "Try 3D" was pressed.
  const [drawing, tell] = useReducer(nextDrawing, undefined, () => ({
    failed: false,
    slowness: 0,
    insist: false,
    // The address can ask for the flat map (`?flat`), which is how to look at it on a device that does not need it.
    askedFlat: new URLSearchParams(window.location.search).has('flat'),
  }));
  const fail = useCallback(() => tell('fail'), []);
  const slow = useCallback(() => tell('slow'), []);
  /** Why the flat map is showing, or null when the 3D city is. */
  const flat = flatReason(webgl, drawing);
  // The first time the scene says it is slow, it gets fewer pixels to draw.
  const pixelRatio = drawing.slowness >= 1 ? 1 : Math.min(window.devicePixelRatio || 1, 2);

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
    // Whoever moved the year or pressed play while the city was loading has started without it: the arrival must not take the year back.
    if (!reducedMotion && !timeline.hasMoved()) timeline.startIntro();
  }, [timeline, reducedMotion]);
  // Whoever touches the page during the arrival takes over from it.
  const arriving = useTimelineMode(timeline) === 'intro';
  useEffect(() => {
    if (!arriving) return;
    const takeOver = (event: Event) => {
      // A press on the play button ends in a click, and the click does the pausing. Pausing here as well would turn that click into "play".
      if (pressesPlayButton(event)) return;
      timeline.pause();
    };
    const inputs = ['pointerdown', 'keydown', 'wheel'] as const;
    for (const input of inputs) window.addEventListener(input, takeOver, { passive: true });
    return () => {
      for (const input of inputs) window.removeEventListener(input, takeOver);
    };
  }, [timeline, arriving]);

  const city = loading.state === 'ready' ? loading.city : null;

  /** The building being pointed at, by id. */
  const [pointed, setPointed] = useState<number | null>(null);

  // A moment: a year and a view chosen together, with a sentence and a picture.
  const [moment, setMoment] = useState<Moment | null>(null);
  /** The view the scene was last asked to fly to. A fresh object each time, so asking for the same place twice flies twice. */
  const [view, setView] = useState<CameraView | null>(null);
  const choose = useCallback(
    (chosen: Moment) => {
      // Choosing a moment is a start of its own, even when its year is the one already on show.
      arrived.current = true;
      timeline.seek(chosen.year);
      setMoment(chosen);
      setView({ ...chosen.view });
      // A finger never leaves the model as a mouse does, so the last building tapped would keep the card from the moment's own.
      setPointed(null);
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
      {/* Everything laid over the model. It comes first so the title is read first; the stylesheet stacks it above the stage. */}
      <div className="rail">
        <header className="masthead">
          <h1>Strata</h1>
          <p className="place">
            Manhattan, {summary.firstYear} to today
          </p>
          <p className="claim">{WHAT_THIS_SHOWS}</p>
        </header>
        {city && flat !== null && (
          <p className="flat-note">
            {FLAT_REASONS[flat]}
            {(flat === 'slow' || flat === 'asked') && city.mesh && (
              <button type="button" onClick={() => tell('insist')}>
                Try 3D
              </button>
            )}
          </p>
        )}
        <BuildingCard card={card} />
        <MomentNote moment={moment} onClose={closeMoment} />
      </div>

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
        {city?.mesh && flat === null && (
          <SceneBoundary onFail={fail}>
            <Suspense fallback={<p className="stage-note">Loading the city…</p>}>
              <CityScene
                mesh={city.mesh}
                index={city.index}
                timeline={timeline}
                reducedMotion={reducedMotion}
                view={view}
                onPoint={setPointed}
                highlight={shown}
                onSlow={slow}
                onFail={fail}
                onReady={arrive}
                pixelRatio={pixelRatio}
              />
            </Suspense>
          </SceneBoundary>
        )}
        {city && flat !== null && <FlatMap index={city.index} ground={city.ground} timeline={timeline} view={view} highlight={shown} />}
      </div>

      <div className="plate">
        <Timeline timeline={timeline} summary={summary} />
        <div className="below">
          <Moments moments={MOMENTS} active={moment?.id ?? null} lastYear={summary.lastYear} onChoose={choose} />
          <AboutData summary={summary} />
        </div>
      </div>
    </main>
  );
}

/**
 * Catches a 3D scene that throws (its code won't download, the renderer can't
 * start) and tells the page, which shows the flat map instead. A lost graphics
 * context throws nothing; the scene reports that through its own `onFail`.
 */
class SceneBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch() {
    this.props.onFail();
  }

  override render() {
    return this.state.failed ? null : this.props.children;
  }
}
