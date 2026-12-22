import type { ReactNode } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import type { ChallengeScore } from '../challenge/score';
import { BLACK_FRIDAY_CONFIG } from '../simulation/config';
import type { SimulationSnapshot } from '../simulation/types';
import { formatClock, SERVICE_LABELS } from './topology';

const duration = BLACK_FRIDAY_CONFIG.durationMs!;
const scenarioIdentity = `Seed: ${BLACK_FRIDAY_CONFIG.seed} · Scenario version: ${BLACK_FRIDAY_CONFIG.version}`;
export const primaryAction =
  'h-auto min-h-11 min-w-11 rounded-none border-2 border-fault-ink bg-fault-ink px-4 py-2 font-bold whitespace-normal text-white hover:bg-fault-cobalt focus-visible:outline-fault-paper';

interface ChallengeSlabProps {
  mode: 'free-play' | 'challenge';
  snapshot: SimulationSnapshot;
  score: ChallengeScore | null;
  onStart(): void;
  onReset(): void;
  onFreePlay?(): void;
  sharing?: ReactNode;
  error?: boolean;
}

export function ChallengeSlab({
  mode,
  snapshot,
  score,
  onStart,
  onReset,
  onFreePlay,
  sharing,
  error,
}: ChallengeSlabProps) {
  const inChallenge = mode === 'challenge';
  const { successfulCheckouts, admittedCheckouts } = snapshot.metrics;
  return (
    <section
      aria-labelledby="challenge-heading"
      className="border-y-2 border-fault-ink bg-fault-yellow"
    >
      <div className="mx-auto max-w-[90rem] px-4 py-5 sm:px-8 lg:px-10">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <h2
            id="challenge-heading"
            className="max-w-[18ch] font-display text-4xl leading-[0.95] font-black tracking-[-0.035em] text-balance sm:text-5xl lg:text-6xl"
          >
            {score ? 'Black Friday result' : 'Survive Black Friday'}
          </h2>
          {score && (
            <p className="font-display text-5xl leading-none font-black tabular-nums sm:text-6xl">
              {score.score}
              <span className="text-2xl"> / 100</span>
            </p>
          )}
          <div className="fixed inset-x-0 bottom-0 z-30 flex min-h-16 flex-wrap items-center gap-2 border-t-2 border-fault-ink bg-fault-yellow px-4 py-2 sm:relative sm:z-auto sm:min-h-0 sm:border-0 sm:p-0">
            {!inChallenge && (
              <Button
                className={`${primaryAction} w-full sm:w-auto`}
                onClick={onStart}
                disabled={error}
              >
                Survive Black Friday
              </Button>
            )}
            {score && (
              <Button className={primaryAction} onClick={onReset}>
                Run challenge again
              </Button>
            )}
            {inChallenge && !score && (
              <span className="font-bold tabular-nums sm:hidden">
                {formatClock(duration - snapshot.timeMs)} left
              </span>
            )}
            {inChallenge && onFreePlay && (
              <Button
                className={`${primaryAction} ml-auto sm:ml-0`}
                onClick={onFreePlay}
              >
                Free play
              </Button>
            )}
          </div>
        </div>
        {score ? (
          <div className="mt-4">
            <dl className="grid max-w-4xl grid-cols-1 border-y border-fault-ink sm:grid-cols-3">
              <div className="border-b border-fault-ink py-2 sm:border-b-0">
                <dt className="font-bold">Completion</dt>
                <dd>
                  {(score.completionRate * 70).toFixed(1)} / 70 pts ·{' '}
                  {successfulCheckouts}/{admittedCheckouts} checkouts
                </dd>
              </div>
              <div className="border-b border-fault-ink py-2 sm:border-b-0">
                <dt className="font-bold">Latency</dt>
                <dd>
                  {(score.latency * 20).toFixed(1)} / 20 pts · p95{' '}
                  {score.p95SuccessfulLatencyMs === null
                    ? 'n/a'
                    : `${score.p95SuccessfulLatencyMs} ms`}
                </dd>
              </div>
              <div className="py-2">
                <dt className="font-bold">Efficiency</dt>
                <dd>
                  {(score.efficiency * 10).toFixed(1)} / 10 pts ·{' '}
                  {score.averageMitigationCost.toFixed(2)} average cost
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-sm">{scenarioIdentity}</p>
            {sharing}
          </div>
        ) : (
          <>
            {inChallenge ? (
              <p className="mt-3 font-bold tabular-nums">
                {formatClock(snapshot.timeMs)} elapsed ·{' '}
                {formatClock(duration - snapshot.timeMs)} remaining ·{' '}
                {successfulCheckouts}/{admittedCheckouts} successful ·{' '}
                {snapshot.activeMitigationCost} active cost
              </p>
            ) : (
              <p className="mt-3 max-w-[60ch]">
                Keep checkouts moving for 90 seconds as traffic climbs and two
                services fail.
              </p>
            )}
            <ol
              aria-label="Scheduled incidents"
              className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm"
            >
              {BLACK_FRIDAY_CONFIG.incidents.map((incident) => (
                <li key={incident.atMs} className="font-bold tabular-nums">
                  {formatClock(incident.atMs)}{' '}
                  {SERVICE_LABELS[incident.serviceId]}{' '}
                  {incident.kind === 'slow' ? 'slowdown' : 'outage'}
                  {inChallenge && snapshot.timeMs >= incident.atMs && (
                    <span className="font-normal"> · occurred</span>
                  )}
                </li>
              ))}
            </ol>
            {!inChallenge && (
              <p className="mt-2 text-sm">
                Traffic (checkouts/s){' '}
                {BLACK_FRIDAY_CONFIG.trafficWaves
                  .map(
                    (wave) => `${formatClock(wave.atMs)} ${wave.ratePerSecond}`,
                  )
                  .join(' · ')}
              </p>
            )}
            <p className="mt-1 text-sm">{scenarioIdentity}</p>
          </>
        )}
      </div>
    </section>
  );
}
