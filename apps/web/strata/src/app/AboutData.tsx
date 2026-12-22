import { X } from 'lucide-react';
import { useRef } from 'react';

import type { Summary } from '../city/summary';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const count = new Intl.NumberFormat('en-US');

/** The one credit that stays on the page. */
export const DATA_CREDIT = 'Building data: NYC Open Data.';

/**
 * The credit line and the "About the data" panel: where the data comes from,
 * when it was fetched, what it cannot show, and who made the rest. A native
 * dialog, so the browser keeps focus inside it and Escape closes it.
 */
export function AboutData({ summary }: { summary: Summary }) {
  const dialog = useRef<HTMLDialogElement | null>(null);
  const fetched = day.format(new Date(`${summary.fetched}T00:00:00Z`));
  return (
    <>
      <p className="credit">
        {DATA_CREDIT}{' '}
        <button type="button" onClick={() => dialog.current?.showModal()}>
          About the data
        </button>
      </p>

      <dialog ref={dialog} className="about" aria-labelledby="about-heading">
        <h2 id="about-heading">About the data</h2>
        <button type="button" className="about-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <X aria-hidden="true" />
        </button>

        <p>
          Every building here comes from Building Footprints, a public data set kept by the City of New York and published on NYC Open Data.
          The land and the parks come from the city’s Borough Boundaries and Parks Properties data sets. All three were fetched on {fetched}.
          Nothing is fetched from the city while you use the page.
        </p>

        <h3>What it cannot show</h3>
        <ul>
          <li>
            <strong>Only what still stands.</strong> The data lists the {count.format(summary.total)} buildings standing today. A demolished
            building is not in it, so an earlier year shows the survivors from then, not the city as it was.
          </li>
          <li>
            <strong>Old years are rounded.</strong> Before 2002 the city often recorded a building’s year to the nearest five or ten. Those
            years are approximate, and the details say “approx.”
          </li>
          <li>
            <strong>The animation is smoother than the records.</strong> So that thousands of buildings do not appear in one rounded year,
            the animation spreads them over the ten years around it. Counts and details always use the recorded year.
          </li>
          <li>
            <strong>Some facts are missing.</strong> {count.format(summary.noYear)} buildings have no recorded year and appear only at the
            present, in grey. {count.format(summary.noHeight)} have no recorded height and are drawn one storey tall.
          </li>
          <li>
            <strong>The shapes are simple.</strong> Each building is its outline pushed up to the height of its roof: no roof shapes, no
            setbacks, no spires.
          </li>
          <li>
            <strong>The chart is not to scale.</strong> The bars under the timeline use a square-root scale, so the thin early decades can
            be seen at all.
          </li>
        </ul>

        <h3>Credits</h3>
        <ul>
          <li>Buildings, land and parks: City of New York, through NYC Open Data.</li>
          <li>
            Pictures, all in the public domain: William Bridges (1811) and Detroit Publishing Co. (1905), from the Library of Congress; US
            Army Air Forces (undated) and Wil Blanche (1973), from the US National Archives.
          </li>
          <li>Type: Sofia Sans, by the Sofia Sans Project Authors. Icons: Lucide.</li>
          <li>Drawn in the browser with three.js and React Three Fiber; outlines are cut into triangles with earcut.</li>
        </ul>
      </dialog>
    </>
  );
}
