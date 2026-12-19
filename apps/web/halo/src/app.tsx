import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import chamber from './assets/anechoic.jpg';
import cutaway from './assets/altec-cutaway.jpg';
import metal from './assets/brushed-metal.jpg';
import { Headphone } from './headphone';

const plate = [
  ['Driver', '40 mm'],
  ['Weight', '268 g'],
  ['Hours', '48'],
  ['Body', 'Unibody'],
  ['Pad', 'Replaceable'],
  ['Link', 'Wireless'],
] as const;

function Mark(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="currentColor" />
      <rect x="14" y="1" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="1" y="14" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="14" y="14" width="9" height="9" fill="currentColor" />
    </svg>
  );
}

function Frame({
  tone,
  children,
}: {
  tone: 'light' | 'dark' | 'void';
  children: ReactNode;
}): ReactNode {
  return (
    <div className={`frame tone-${tone}`}>
      <span className="frame-edge top" aria-hidden="true" />
      <span className="frame-edge left" aria-hidden="true" />
      <div className="frame-body">{children}</div>
      <span className="frame-edge right" aria-hidden="true" />
      <span className="frame-edge bottom" aria-hidden="true" />
    </div>
  );
}

function Preorder(): ReactNode {
  const [choice, setChoice] = useState<'i' | 'ii'>('i');
  const [noted, setNoted] = useState(false);

  function onModel(event: ChangeEvent<HTMLInputElement>) {
    setChoice(event.target.value === 'ii' ? 'ii' : 'i');
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNoted(true);
  }

  return (
    <section id="preorder" className="chapter tone-dark" aria-labelledby="preorder-title">
      <Frame tone="dark">
        <form className="preorder" onSubmit={onSubmit}>
          <div>
            <h2 id="preorder-title">Mark a preorder.</h2>
            <p className="lede">Two rings. Neither one can be bought.</p>
            <button className="submit" type="submit" disabled={noted}>
              {noted ? 'Noted' : 'Mark this preorder'}
            </button>
            <output className="status">
              {noted
                ? 'Noted. Halo is not for sale, and nothing was charged.'
                : 'A fiction. Nothing is charged, and no account is opened.'}
            </output>
          </div>
          <fieldset className="choices">
            <legend className="sr-only">Model</legend>
            <label className="choice">
              <input
                type="radio"
                name="model"
                value="i"
                checked={choice === 'i'}
                onChange={onModel}
              />
              <span className="v">Halo</span>
              <span className="mark">Mark 480</span>
              <small>Brushed silver. 48 hours. 268 g.</small>
            </label>
            <label className="choice">
              <input
                type="radio"
                name="model"
                value="ii"
                checked={choice === 'ii'}
                onChange={onModel}
              />
              <span className="v">Halo II</span>
              <span className="mark">Mark 720</span>
              <small>Lacquer black. 32 hours. 304 g. A cable, too.</small>
            </label>
          </fieldset>
        </form>
      </Frame>
    </section>
  );
}

export function App(): ReactNode {
  return (
    <>
      <a className="skip" href="#ring">
        Skip to the ring
      </a>
      <header className="nav">
        <a className="brand" href="#ring">
          <Mark />
          Halo
        </a>
        <a className="nav-cta" href="#preorder">
          Preorder
        </a>
      </header>
      <main>
        <section id="ring" className="chapter tone-light" aria-labelledby="hero-title">
          <Frame tone="light">
            <div className="hero-split">
              <div className="hero-copy">
                <h1 id="hero-title">One ring. Both ears.</h1>
              </div>
              <div className="hero-stage">
                <img
                  className="plane-photo"
                  src={metal}
                  alt=""
                />
                <span className="horizon" aria-hidden="true" />
                <div className="hero-object">
                  <Headphone view="front" title="Halo, a silver ring drawn from the front" />
                </div>
                <div className="hero-reflection" aria-hidden="true">
                  <Headphone view="front" decorative />
                </div>
              </div>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-dark" aria-labelledby="unibody-title">
          <Frame tone="dark">
            <div className="chapter-grid">
              <div>
                <h2 id="unibody-title">Machined as a single piece.</h2>
                <p className="lede">
                  The band and both cups are one piece of aluminum. No hinge. No seam a
                  fingernail can find.
                </p>
              </div>
              <figure className="shot">
                <img
                  src={metal}
                  alt="Brushed metal in close photograph, public domain."
                />
              </figure>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-light" aria-labelledby="section-title">
          <Frame tone="light">
            <div className="chapter-grid">
              <div>
                <h2 id="section-title">The driver, in section.</h2>
                <p className="lede">
                  Open the ring and the order is metal, magnet, coil, diaphragm, pad, then air.
                </p>
              </div>
              <figure className="shot shot-plate">
                <img
                  src={cutaway}
                  alt="Cutaway plate of a loudspeaker driver, public domain, 1955."
                />
              </figure>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-void" aria-labelledby="silence-title">
          <Frame tone="void">
            <div className="chamber">
              <img
                src={chamber}
                alt="An empty anechoic chamber, wedges covering the walls."
              />
              <h2 id="silence-title">Outside stays outside.</h2>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-light" aria-labelledby="hours-title">
          <Frame tone="light">
            <div className="quiet">
              <h2 id="hours-title" className="hours-title">
                <span className="num">48</span>
                <span className="hours">Hours on a charge.</span>
              </h2>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-dark" aria-labelledby="plate-title">
          <Frame tone="dark">
            <div className="chapter-grid">
              <h2 id="plate-title">The plate.</h2>
              <div className="plate">
                {plate.map(([label, value]) => (
                  <article key={label}>
                    <p className="k">{label}</p>
                    <p className="v">{value}</p>
                  </article>
                ))}
              </div>
            </div>
          </Frame>
        </section>

        <section className="chapter tone-light" aria-labelledby="compare-title">
          <Frame tone="light">
            <div className="chapter-grid">
              <h2 id="compare-title">Two rings.</h2>
              <div className="compare">
                <article>
                  <h3>Halo</h3>
                  <ul>
                    <li><span>Finish</span><span>Brushed silver</span></li>
                    <li><span>Driver</span><span>40 mm</span></li>
                    <li><span>Hours</span><span>48</span></li>
                    <li><span>Weight</span><span>268 g</span></li>
                    <li><span>Link</span><span>Wireless</span></li>
                    <li><span>Mark</span><span>480</span></li>
                  </ul>
                </article>
                <article>
                  <h3>Halo II</h3>
                  <ul>
                    <li><span>Finish</span><span>Lacquer black</span></li>
                    <li><span>Driver</span><span>50 mm</span></li>
                    <li><span>Hours</span><span>32</span></li>
                    <li><span>Weight</span><span>304 g</span></li>
                    <li><span>Link</span><span>Wireless, cable</span></li>
                    <li><span>Mark</span><span>720</span></li>
                  </ul>
                </article>
              </div>
            </div>
          </Frame>
        </section>

        <Preorder />
      </main>
      <footer className="credits">
        <p>
          Open images, stored with this page. Brushed metal by Gordeonbleu, public domain.
          Loudspeaker section, CC0. Anechoic chamber by Tom Marvel,{' '}
          <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, shown darkened.
        </p>
      </footer>
    </>
  );
}
