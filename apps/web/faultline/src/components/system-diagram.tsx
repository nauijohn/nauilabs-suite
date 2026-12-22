import { EDGE_IDS } from '../simulation/config';
import type {
  EdgeId,
  ServiceId,
  SimulationSnapshot,
} from '../simulation/types';
import { DIAGRAM_SIZE, RequestCanvas } from './request-canvas';
import { HealthMark, ServicePictogram } from './service-pictograms';
import { edgeLabel, formatClock, ROUTES, SERVICE_LABELS } from './topology';

interface SystemDiagramProps {
  snapshot: SimulationSnapshot;
  selectedId: ServiceId;
  highlightedEdge: EdgeId | null;
  onSelect(serviceId: ServiceId): void;
}

const placardPositions: Record<ServiceId, string> = {
  gateway: 'left-[17%] top-[27%] sm:left-[13%] sm:top-[42%]',
  orders: 'left-1/2 top-[27%] sm:left-[47%] sm:top-[42%]',
  payments: 'left-[83%] top-[27%] sm:left-[79%] sm:top-[23%]',
  database: 'left-[75%] top-[77%] sm:left-[79%] sm:top-[74%]',
  queue: 'left-[26%] top-[77%] sm:left-[30%] sm:top-[77%]',
};

const serviceIds = Object.keys(SERVICE_LABELS) as ServiceId[];

function RouteLayer({
  snapshot,
  highlightedEdge,
  layout,
}: {
  snapshot: SimulationSnapshot;
  highlightedEdge: EdgeId | null;
  layout: 'wide' | 'phone';
}) {
  const routeIds = ['entry', ...EDGE_IDS] as const;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 size-full ${layout === 'wide' ? 'hidden sm:block' : 'sm:hidden'}`}
    >
      {routeIds.map((edgeId) => {
        const route = ROUTES[edgeId][layout];
        const points = route.map((point) => point.join(',')).join(' ');
        const [last, end] = route.slice(-2);
        const [targetX, targetY] = end;
        const dx = Math.sign(targetX - last[0]);
        const dy = Math.sign(targetY - last[1]);
        const backX = targetX - dx * 1.1;
        const backY = targetY - dy * 2;
        const arrow = `${targetX},${targetY} ${backX - dy * 0.65},${backY - dx * 1.2} ${backX + dy * 0.65},${backY + dx * 1.2}`;
        const affected =
          edgeId !== 'entry' &&
          ((edgeId.split('-') as ServiceId[]).some(
            (serviceId) => snapshot.services[serviceId].health !== 'healthy',
          ) ||
            snapshot.breakers[edgeId] !== 'closed');
        return (
          <g
            key={edgeId}
            className={affected ? 'text-fault-coral' : 'text-fault-ink'}
          >
            {edgeId === highlightedEdge && (
              <polyline
                points={points}
                fill="none"
                className="stroke-fault-yellow"
                strokeWidth="10"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <polyline
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth={affected ? 2.5 : 1.5}
              strokeDasharray={affected ? '6 4' : undefined}
              vectorEffect="non-scaling-stroke"
            />
            <polygon points={arrow} fill="currentColor" />
          </g>
        );
      })}
    </svg>
  );
}

export function SystemDiagram({
  snapshot,
  selectedId,
  highlightedEdge,
  onSelect,
}: SystemDiagramProps) {
  const { admittedCheckouts, successfulCheckouts, failedCheckouts } =
    snapshot.metrics;
  const affectedRoutes = EDGE_IDS.filter(
    (edge) =>
      (edge.split('-') as ServiceId[]).some(
        (id) => snapshot.services[id].health !== 'healthy',
      ) || snapshot.breakers[edge] !== 'closed',
  );
  return (
    <section aria-label="Live shop topology" className="min-w-0">
      <div className="flex min-h-10 flex-wrap items-baseline justify-between gap-x-3 border-b border-fault-ink pb-2">
        <h2 className="font-display text-xl font-black tracking-tight sm:text-2xl">
          The shop floor
        </h2>
        <span className="font-bold tabular-nums">
          <span className="sr-only">Simulation time </span>
          {formatClock(snapshot.timeMs)}
        </span>
      </div>
      <div className="relative">
        <div className={`relative ${DIAGRAM_SIZE}`}>
          <RouteLayer
            snapshot={snapshot}
            highlightedEdge={highlightedEdge}
            layout="wide"
          />
          <RouteLayer
            snapshot={snapshot}
            highlightedEdge={highlightedEdge}
            layout="phone"
          />
          {serviceIds.map((id) => {
            const { health, instances, queueDepth } = snapshot.services[id];
            const selected = id === selectedId;
            return (
              <button
                type="button"
                key={id}
                aria-label={`${SERVICE_LABELS[id]}, ${health}`}
                aria-pressed={selected}
                onClick={() => onSelect(id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelect(id);
                  }
                }}
                className={`absolute z-10 flex min-h-11 min-w-11 w-[26%] max-w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center border-fault-ink px-0.5 py-1.5 text-center sm:w-[16%] sm:py-2 ${placardPositions[id]} ${selected ? 'border-4 bg-fault-yellow' : 'border-2 bg-fault-paper hover:bg-fault-yellow/30'}`}
              >
                <ServicePictogram
                  id={id}
                  className="size-7 sm:size-10 xl:size-14"
                />
                <span className="font-display text-[0.83rem] leading-tight font-black sm:text-base xl:text-lg">
                  {SERVICE_LABELS[id]}
                </span>
                <span className="mt-0.5 flex items-center gap-1 text-xs font-bold capitalize sm:text-sm">
                  <HealthMark health={health} />
                  {health}
                </span>
                <span className="text-[0.6875rem] leading-tight tabular-nums sm:text-xs">
                  {queueDepth} waiting · {instances.length}{' '}
                  {instances.length === 1 ? 'instance' : 'instances'}
                </span>
              </button>
            );
          })}
        </div>
        <RequestCanvas
          requests={snapshot.requests}
          running={snapshot.running}
        />
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-y border-fault-ink py-2.5 text-sm tabular-nums">
        <span>
          <b>{admittedCheckouts}</b> checkouts
        </span>
        <span>
          <b>{successfulCheckouts}</b> successful
        </span>
        <span>
          <b>{failedCheckouts}</b> failed
        </span>
      </div>
      {affectedRoutes.length > 0 && (
        <p className="mt-2 text-sm">
          <b>Affected routes</b> {affectedRoutes.map(edgeLabel).join(' · ')}
        </p>
      )}
    </section>
  );
}
