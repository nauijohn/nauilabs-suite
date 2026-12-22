import { X } from 'lucide-react';

import type { Moment } from './moment-list';

/** The year a moment's button shows: the last one reads as "Today", since its year is whenever the data was fetched. */
const yearOf = (moment: Moment, lastYear: number) => (moment.year === lastYear ? null : moment.year);

/**
 * The jump-to buttons: each takes the year and the camera to one moment in the
 * city's history. Plain buttons, so they work from the keyboard and before the
 * 3D city has arrived.
 */
export function Moments({
  moments,
  active,
  lastYear,
  onChoose,
}: {
  moments: ReadonlyArray<Moment>;
  /** The id of the moment on show, or null. */
  active: string | null;
  lastYear: number;
  onChoose: (moment: Moment) => void;
}) {
  return (
    <nav className="moments" aria-label="Jump to a moment">
      <p className="moments-lead" aria-hidden="true">
        Jump to
      </p>
      <ul>
        {moments.map((moment) => (
          <li key={moment.id}>
            <button
              type="button"
              aria-pressed={moment.id === active}
              onClick={(event) => {
                // On a phone the row scrolls sideways: bring the chosen moment fully into view.
                event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'center' });
                onChoose(moment);
              }}
            >
              {yearOf(moment, lastYear) !== null && <span className="moment-year">{moment.year}</span>}
              {moment.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The moment on show: its picture from the time, one sentence, and who to
 * thank for the picture. Announced politely, so choosing a moment from the
 * keyboard reads its sentence out.
 */
export function MomentNote({ moment, onClose }: { moment: Moment | null; onClose: () => void }) {
  return (
    <section className="note" aria-live="polite" aria-label="About this moment" hidden={moment === null}>
      {moment && (
        <>
          {moment.image && (
            <figure>
              <img src={`${import.meta.env.BASE_URL}${moment.image.src}`} alt={moment.image.alt} width={moment.image.width} height={moment.image.height} />
              <figcaption>Picture: {moment.image.credit}</figcaption>
            </figure>
          )}
          <p className="note-caption">{moment.caption}</p>
          <button type="button" className="note-close" aria-label="Close" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  );
}
