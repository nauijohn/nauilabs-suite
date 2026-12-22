import type { Health, ServiceId } from '../simulation/types';

const silhouettes = {
  gateway:
    'M6 57V28a26 26 0 0 1 52 0v29H45V29a13 13 0 0 0-26 0v28H6Zm17-25 10-10 10 10h-6v15h-8V32h-6Z',
  orders:
    'M19 4h40v43h-7V11H19V4Zm-8 9h38v43l-6-4-6 4-6-4-6 4-7-4-7 4V13Zm8 11v4h22v-4H19Zm0 9v4h22v-4H19Zm0 9v4h14v-4H19Z',
  payments:
    'M32 3 40 8 50 8 54 17 61 24 59 34 61 43 52 49 48 58 38 58 32 62 24 57 14 58 10 49 3 43 5 33 3 24 11 17 15 8 24 8 32 3Zm-6 38 19-19-5-5-14 14-6-6-5 5 11 11Z',
  database:
    'M32 5c14 0 26 5 26 11S46 27 32 27 6 22 6 16 18 5 32 5ZM6 23c5 5 17 8 26 8s21-3 26-8v13c0 6-12 11-26 11S6 42 6 36V23Zm0 19c5 5 17 9 26 9s21-4 26-9v7c0 6-12 11-26 11S6 55 6 49v-7Z',
  queue:
    'M5 6h43v13H5V6Zm0 21h47v13H5V27Zm0 21h54v13H5V48ZM53 6l9 6.5-9 6.5V6Z',
} satisfies Record<ServiceId, string>;

export function ServicePictogram({
  id,
  className,
}: {
  id: ServiceId;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path fill="currentColor" fillRule="evenodd" d={silhouettes[id]} />
    </svg>
  );
}

const healthMarks = {
  healthy: {
    frame: 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Z',
    mark: 'm4.5 8 2.3 2.3 4.7-5',
    color: 'fill-fault-teal',
  },
  degraded: {
    frame: 'M8 1 16 15H0Z',
    mark: 'M8 5v4m0 2v1',
    color: 'fill-fault-yellow',
  },
  down: {
    frame: 'M5 1h6l4 4v6l-4 4H5l-4-4V5Z',
    mark: 'm5.5 5.5 5 5m0-5-5 5',
    color: 'fill-fault-coral',
  },
};

export function HealthMark({ health }: { health: Health }) {
  const { frame, mark, color } = healthMarks[health];
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 16 16" aria-hidden="true">
      <path d={frame} className={color} />
      <path
        d={mark}
        fill="none"
        strokeWidth="1.5"
        className="stroke-fault-ink"
      />
    </svg>
  );
}
