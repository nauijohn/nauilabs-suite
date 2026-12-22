import { useEffect, useRef, useState } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { shareChallenge } from '../challenge/browser-share';
import { calculateChallengeScore } from '../challenge/score';
import {
  createChallengeUrl,
  createShareSummary,
  parseChallengeQuery,
} from '../challenge/share';
import { ChallengeSlab, primaryAction } from '../components/challenge-slab';
import { EventLog } from '../components/event-log';
import { HealthMark } from '../components/service-pictograms';
import {
  controlClass,
  ServiceInspector,
} from '../components/service-inspector';
import { SystemDiagram } from '../components/system-diagram';
import { SimulationController } from '../controller/simulation-controller';
import { useSimulation } from '../hooks/use-simulation';
import { BLACK_FRIDAY_CONFIG } from '../simulation/config';
import type { EdgeId, ServiceId } from '../simulation/types';

export interface AppProps {
  controller?: SimulationController;
}

export default function App({ controller: suppliedController }: AppProps = {}) {
  const [ownedController] = useState(() =>
    suppliedController
      ? null
      : new SimulationController(undefined, undefined, false),
  );
  const controller = suppliedController ?? ownedController!;
  const {
    snapshot: { simulation, mode, paused, error },
    actions,
  } = useSimulation(controller);
  const [selectedId, setSelectedId] = useState<ServiceId>('gateway');
  const [invited, setInvited] = useState(true);
  const [highlightedEdge, setHighlightedEdge] = useState<EdgeId | null>(null);
  const [shareSummary, setShareSummary] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  const [invalidQuery, setInvalidQuery] = useState(false);
  const run = useRef(0);
  const shareField = useRef<HTMLTextAreaElement>(null);
  const score =
    mode === 'challenge' && simulation.ended && !error
      ? calculateChallengeScore(
          simulation.metrics,
          BLACK_FRIDAY_CONFIG.durationMs!,
        )
      : null;
  const serviceHealth = Object.values(simulation.services).map(
    (service) => service.health,
  );
  const health = serviceHealth.includes('down')
    ? 'down'
    : serviceHealth.includes('degraded')
      ? 'degraded'
      : 'healthy';

  useEffect(() => {
    if (!ownedController) return;
    ownedController.connect();
    return ownedController.destroy;
  }, [ownedController]);

  useEffect(() => {
    if (shareSummary && shareField.current) {
      shareField.current.focus();
      shareField.current.select();
    }
  }, [shareSummary]);

  function clearInterface() {
    run.current += 1;
    setSelectedId('gateway');
    setInvited(true);
    setHighlightedEdge(null);
    setShareSummary('');
    setShareStatus('');
    setInvalidQuery(false);
  }

  function reset() {
    clearInterface();
    actions.reset();
  }

  function startChallenge() {
    clearInterface();
    const { search } = window.location;
    setInvalidQuery(Boolean(search) && !parseChallengeQuery(search).valid);
    actions.startChallenge();
  }

  function startFreePlay() {
    clearInterface();
    actions.startFreePlay();
  }

  async function handleShare() {
    if (!score) return;
    const runAtShare = run.current;
    const { origin, pathname } = window.location;
    const summary = createShareSummary(
      score,
      createChallengeUrl(`${origin}${pathname}`),
    );
    const outcome = await shareChallenge(summary);
    if (run.current !== runAtShare) return;
    const messages = {
      selectable: 'Select and copy your result.',
      shared: 'Share sheet opened.',
      copied: 'Result copied to clipboard.',
      cancelled: 'Sharing cancelled.',
    };
    setShareStatus(messages[outcome]);
    setShareSummary(outcome === 'selectable' ? summary : '');
    if (outcome === 'selectable' && shareField.current) {
      shareField.current.focus();
      shareField.current.select();
    }
  }

  return (
    <main className="min-h-screen bg-fault-paper pb-16 text-fault-ink sm:pb-0">
      <header className="border-b-2 border-fault-ink bg-fault-cobalt text-white">
        <div className="mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 py-4 sm:px-8 lg:px-10 lg:py-4">
          <div>
            <h1 className="font-display text-5xl leading-[0.86] font-black tracking-[-0.04em] sm:text-7xl lg:text-[4.75rem]">
              Faultline
            </h1>
            <p className="mt-2 text-base font-bold sm:text-lg">
              A distributed system you can break.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 inline-flex items-center gap-2 font-bold capitalize">
              <HealthMark health={health} />
              Shop {health}
            </span>
            <Button
              className={`${controlClass} focus-visible:outline-white`}
              disabled={Boolean(error || simulation.ended)}
              onClick={paused ? actions.resume : actions.pause}
            >
              {paused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              className={`${controlClass} focus-visible:outline-white`}
              onClick={reset}
            >
              Reset
            </Button>
          </div>
        </div>
      </header>
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 border-b-2 border-fault-ink bg-fault-coral px-4 py-3 font-bold sm:px-8"
        >
          <p>Simulation stopped: {error}</p>
          <Button className={controlClass} onClick={reset}>
            Reset simulation
          </Button>
        </div>
      )}
      <div className="mx-auto max-w-[90rem] px-4 py-4 sm:px-8 lg:px-10">
        {invalidQuery && (
          <output className="mb-3 block text-sm">
            Invalid challenge parameters were replaced with the canonical Black
            Friday scenario.
          </output>
        )}
        <div className="mb-3 flex min-h-6 flex-wrap justify-between gap-x-3">
          {invited && (
            <p className="font-bold">Select a service. Break something.</p>
          )}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(19rem,24rem)] lg:gap-8">
          <div className="contents lg:block lg:space-y-4">
            <SystemDiagram
              snapshot={simulation}
              selectedId={selectedId}
              highlightedEdge={highlightedEdge}
              onSelect={(id) => {
                setInvited(false);
                setSelectedId(id);
                setHighlightedEdge(null);
              }}
            />
            <div className="order-2 lg:order-0">
              <EventLog events={simulation.events} />
            </div>
          </div>
          <ServiceInspector
            snapshot={simulation}
            selectedId={selectedId}
            paused={paused}
            disabledReason={
              error
                ? 'Reset the simulation to change the system.'
                : simulation.ended
                  ? 'Start a new run to change the system.'
                  : undefined
            }
            dispatch={actions.dispatch}
            onHighlightEdge={setHighlightedEdge}
            highlightedEdge={highlightedEdge}
          />
        </div>
      </div>
      <ChallengeSlab
        mode={mode}
        snapshot={simulation}
        score={score}
        onStart={startChallenge}
        onReset={startChallenge}
        onFreePlay={startFreePlay}
        error={Boolean(error)}
        sharing={
          <div className="mt-3">
            <Button
              className={primaryAction}
              onClick={() => {
                void handleShare();
              }}
            >
              Share result
            </Button>
            {shareStatus && (
              <output className="mt-2 block text-sm">{shareStatus}</output>
            )}
            {shareSummary && (
              <textarea
                ref={shareField}
                aria-label="Selectable share summary"
                className="mt-2 block w-full max-w-2xl border-2 border-fault-ink bg-fault-paper p-2 text-sm selection:bg-fault-yellow"
                readOnly
                rows={6}
                value={shareSummary}
              />
            )}
          </div>
        }
      />
    </main>
  );
}
