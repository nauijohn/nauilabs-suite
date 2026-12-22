import type { EventRecord } from '../simulation/types';
import { formatClock } from './topology';

export function EventLog({ events }: { events: EventRecord[] }) {
  return (
    <section
      aria-labelledby="event-log-heading"
      className="border-b border-fault-ink pb-3"
    >
      <h2
        id="event-log-heading"
        className="mb-1 font-display text-lg font-black"
      >
        Event log
      </h2>
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="max-h-36 overflow-y-auto"
      >
        {events.length === 0 ? (
          <p className="text-sm">
            Faults, fixes and recoveries will appear here.
          </p>
        ) : (
          <ol className="text-sm">
            {events
              .slice(-12)
              .reverse()
              .map((event) => (
                <li
                  key={event.id}
                  className="grid grid-cols-[3rem_1fr] gap-x-2 border-t border-fault-ink/20 py-1.5"
                >
                  <time className="font-bold tabular-nums">
                    {formatClock(event.timeMs)}
                  </time>
                  <span>
                    <b className="capitalize">{event.kind}</b> · {event.message}
                  </span>
                </li>
              ))}
          </ol>
        )}
      </div>
    </section>
  );
}
