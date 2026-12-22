import { Box, Check, PackageCheck, PackageOpen, Truck } from 'lucide-react';
import type { Stop } from '#lib/quote';

const stops = {
  arrive: { label: 'Arrive and wrap', Icon: Box },
  load: { label: 'Load', Icon: PackageCheck },
  drive: { label: 'Drive', Icon: Truck },
  unload: { label: 'Unload', Icon: PackageOpen },
  done: { label: 'Done by', Icon: Check },
};

export function MovingDay({ schedule }: { schedule: Stop[] }) {
  return (
    <section
      aria-labelledby="day-title"
      className="border-y border-foreground py-8 sm:py-10 lg:py-12"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2 sm:mb-8">
        <h2
          id="day-title"
          className="text-3xl leading-none uppercase sm:text-4xl"
        >
          Moving day
        </h2>
        <p className="text-sm font-semibold text-muted-foreground">
          Estimated from your current load and trip.
        </p>
      </div>
      {schedule.length ? (
        <ol className="grid sm:grid-cols-5">
          {schedule.map(({ id, time }) => {
            const { label, Icon } = stops[id];
            return (
              <li
                key={id}
                className="group relative flex items-center gap-4 pb-5 last:pb-0 sm:block sm:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-5 w-px bg-input group-last:hidden sm:top-5 sm:right-0 sm:bottom-auto sm:left-0 sm:h-px sm:w-auto"
                />
                <span
                  className={`relative grid size-10 shrink-0 place-items-center border border-truck sm:mb-3 ${id === 'done' ? 'bg-truck text-cargo' : 'bg-background text-truck'}`}
                >
                  <Icon size={19} aria-hidden="true" />
                </span>
                <div>
                  <time className="block text-base leading-tight font-extrabold tabular-nums sm:text-lg">
                    {time}
                  </time>
                  <span className="text-sm font-semibold text-muted-foreground">
                    {label}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm font-semibold">
          Pack the truck to see your move schedule.
        </p>
      )}
    </section>
  );
}
