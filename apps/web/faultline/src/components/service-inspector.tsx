import { useId, type ReactNode } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import { MITIGATION_COSTS } from '../simulation/config';
import type {
  EdgeId,
  ServiceId,
  SimulationAction,
  SimulationSnapshot,
} from '../simulation/types';
import { HealthMark } from './service-pictograms';
import { edgeLabel, INCOMING_EDGES, SERVICE_LABELS } from './topology';

export const controlClass =
  'h-auto min-h-11 min-w-11 rounded-none border border-fault-ink bg-fault-paper px-2.5 py-1.5 text-center font-bold whitespace-normal text-fault-ink hover:bg-fault-yellow disabled:opacity-65';

interface ServiceInspectorProps {
  snapshot: SimulationSnapshot;
  selectedId: ServiceId;
  paused: boolean;
  dispatch(action: SimulationAction): void;
  onHighlightEdge(edgeId: EdgeId | null): void;
  highlightedEdge?: EdgeId | null;
  disabledReason?: string;
}

function Control({
  children,
  action,
  dispatch,
  reason,
  describedBy,
  edge,
  onHighlightEdge,
}: {
  children: ReactNode;
  action: SimulationAction;
  dispatch(action: SimulationAction): void;
  reason?: string;
  describedBy?: string;
  edge?: EdgeId;
  onHighlightEdge?(edgeId: EdgeId | null): void;
}) {
  const reasonId = useId();
  const preview =
    edge && onHighlightEdge
      ? {
          onMouseEnter: () => onHighlightEdge(edge),
          onMouseLeave: (event: React.MouseEvent<HTMLButtonElement>) => {
            if (document.activeElement !== event.currentTarget)
              onHighlightEdge(null);
          },
          onFocus: () => onHighlightEdge(edge),
          onBlur: () => onHighlightEdge(null),
        }
      : {};
  return (
    <div className="min-w-0">
      <Button
        type="button"
        className={`${controlClass} w-full`}
        disabled={Boolean(reason || describedBy)}
        nativeButton
        aria-describedby={reason ? reasonId : describedBy}
        onClick={() => dispatch(action)}
        {...preview}
      >
        {children}
      </Button>
      {reason && (
        <p id={reasonId} className="mt-1 text-xs leading-snug">
          {reason}
        </p>
      )}
    </div>
  );
}

function Readout({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs leading-tight">{label}</dt>
      <dd className="mt-0.5 font-display text-xl leading-tight font-black tabular-nums">
        {value}
      </dd>
    </div>
  );
}

export function ServiceInspector({
  snapshot,
  selectedId,
  paused,
  dispatch,
  onHighlightEdge,
  highlightedEdge,
  disabledReason,
}: ServiceInspectorProps) {
  const breakReason = useId();
  const fixReason = useId();
  const current = snapshot.services[selectedId];
  const label = SERVICE_LABELS[selectedId];
  const replica = current.instances.find((instance) =>
    instance.id.endsWith('-1'),
  );
  const blocked =
    disabledReason ??
    (paused ? 'Resume the simulation to change the system.' : undefined);
  const breakControls = {
    dispatch,
    describedBy: blocked ? breakReason : undefined,
  };
  const fixControls = {
    dispatch,
    describedBy: blocked ? fixReason : undefined,
  };
  return (
    <aside
      aria-label="Service inspector"
      className="min-w-0 self-start border-2 border-fault-ink bg-fault-yellow"
    >
      <div className="px-4 pt-3 pb-2 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h2
            aria-label={`${label} inspector`}
            className="font-display text-xl font-black tracking-tight sm:text-2xl"
          >
            {label}
          </h2>
          <span className="inline-flex items-center gap-1 text-sm font-bold capitalize">
            <HealthMark health={current.health} />
            {current.health}
          </span>
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-2">
          <Readout label="Completed" value={current.completed} />
          <Readout label="Waiting" value={current.queueDepth} />
          <Readout
            label="Mean latency"
            value={
              current.completed ? `${Math.round(current.latencyMs)} ms` : '—'
            }
          />
          {selectedId === 'queue' && (
            <Readout
              label="Fulfillment lag"
              value={
                current.fulfillmentLagMs === null
                  ? '—'
                  : `${current.fulfillmentLagMs} ms`
              }
            />
          )}
        </dl>
      </div>
      <div className="border-t-2 border-fault-ink bg-fault-paper/90 px-4 py-3 sm:px-5">
        <h3 className="font-display text-base font-black">Break it</h3>
        <ul className="my-2 space-y-2">
          {current.instances.map((instance) => (
            <li
              key={instance.id}
              className="grid grid-cols-2 items-start gap-2 border-y border-fault-ink/20 py-1.5 text-sm"
            >
              <div>
                <b>{instance.id}</b>
                <p className="text-xs tabular-nums">
                  {instance.crashed ? 'Stopped' : 'Available'} ·{' '}
                  {instance.inFlight} active · {instance.completed} done
                </p>
              </div>
              <Control
                {...breakControls}
                action={{
                  type: 'crash-instance',
                  serviceId: selectedId,
                  instanceId: instance.id,
                }}
                reason={instance.crashed ? 'Instance is stopped.' : undefined}
              >
                Crash {instance.id}
              </Control>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <Control
            {...breakControls}
            action={{
              type: 'slow-service',
              serviceId: selectedId,
              enabled: !current.slowed,
            }}
          >
            {current.slowed ? 'Remove slowdown' : `Slow ${label}`}
          </Control>
          <Control
            {...breakControls}
            action={{
              type: 'flood-service',
              serviceId: selectedId,
              enabled: !current.flooded,
            }}
          >
            {current.flooded ? 'Stop flood' : `Flood ${label}`}
          </Control>
          {(current.slowed || current.flooded) && (
            <p className="col-span-2 text-xs">
              {[
                current.slowed && 'Slowdown active',
                current.flooded && 'Flood active',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          <div className="col-span-2">
            <Control
              {...breakControls}
              action={{ type: 'restore-service', serviceId: selectedId }}
              reason={
                current.health === 'healthy' && !current.flooded
                  ? 'Service is already healthy.'
                  : undefined
              }
            >
              Restore {label}
            </Control>
          </div>
        </div>
        {blocked && (
          <p id={breakReason} className="mt-2 text-sm">
            {blocked}
          </p>
        )}
      </div>
      <div className="border-t border-fault-ink bg-fault-paper/90 px-4 py-3 sm:px-5">
        <h3 className="font-display text-base font-black">Add a fix</h3>
        {INCOMING_EDGES[selectedId].map((edgeId) => (
          <div key={edgeId} className="mt-2">
            <p className="text-sm font-bold">
              <span
                className={
                  highlightedEdge === edgeId ? 'bg-fault-yellow' : undefined
                }
              >
                {edgeLabel(edgeId)}
              </span>
            </p>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <Control
                {...fixControls}
                edge={edgeId}
                onHighlightEdge={onHighlightEdge}
                action={{
                  type: 'set-retries',
                  edgeId,
                  enabled: !snapshot.retries[edgeId],
                }}
              >
                <span>
                  {snapshot.retries[edgeId]
                    ? 'Remove retries'
                    : 'Enable retries'}
                  <span className="sr-only"> on {edgeLabel(edgeId)}</span>
                  <span
                    className="block text-xs font-normal"
                    aria-hidden="true"
                  >
                    {MITIGATION_COSTS.retries} cost
                  </span>
                </span>
              </Control>
              <Control
                {...fixControls}
                edge={edgeId}
                onHighlightEdge={onHighlightEdge}
                action={{
                  type: 'set-breaker',
                  edgeId,
                  enabled: !snapshot.breakersEnabled[edgeId],
                }}
              >
                <span>
                  {snapshot.breakersEnabled[edgeId]
                    ? 'Remove breaker'
                    : 'Enable breaker'}
                  <span className="sr-only"> on {edgeLabel(edgeId)}</span>
                  <span
                    className="block text-xs font-normal"
                    aria-hidden="true"
                  >
                    {MITIGATION_COSTS.breaker} cost
                    {snapshot.breakersEnabled[edgeId] &&
                      ` · ${snapshot.breakers[edgeId]}`}
                  </span>
                </span>
              </Control>
            </div>
          </div>
        ))}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Control
            {...fixControls}
            edge="orders-database"
            onHighlightEdge={onHighlightEdge}
            action={{ type: 'set-cache', enabled: !snapshot.cacheEnabled }}
            reason={
              selectedId !== 'database'
                ? 'Cache applies only to Orders → Database reads.'
                : undefined
            }
          >
            <span>
              {snapshot.cacheEnabled && selectedId === 'database'
                ? 'Remove product cache'
                : 'Add product cache'}
              <span className="block text-xs font-normal" aria-hidden="true">
                {MITIGATION_COSTS.cache} cost
              </span>
            </span>
          </Control>
          <Control
            {...fixControls}
            action={{
              type: replica ? 'remove-replica' : 'add-replica',
              serviceId: selectedId,
            }}
          >
            <span>
              {replica ? 'Remove replica' : 'Add replica'}
              <span className="block text-xs font-normal" aria-hidden="true">
                {MITIGATION_COSTS.replica} cost
              </span>
            </span>
          </Control>
          {!replica && (
            <p className="col-start-2 -mt-1 text-xs leading-snug">
              Base instance cannot be removed.
            </p>
          )}
        </div>
        {selectedId === 'database' && snapshot.cacheEnabled && (
          <p className="mt-2 text-xs tabular-nums">
            {snapshot.metrics.cacheHits} cache hits ·{' '}
            {snapshot.metrics.cacheMisses} misses ·{' '}
            {snapshot.metrics.databaseWrites} writes
          </p>
        )}
        {blocked && (
          <p id={fixReason} className="mt-2 text-sm">
            {blocked}
          </p>
        )}
      </div>
    </aside>
  );
}
