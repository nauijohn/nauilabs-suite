import { useEffect, useRef, useState } from 'react';

function SwitchDiagram() {
  return (
    <svg
      className="switch-diagram"
      viewBox="0 0 600 680"
      role="img"
      aria-labelledby="switch-title switch-description"
    >
      <title id="switch-title">Forge switch cross-section</title>
      <desc id="switch-description">
        The housing, spring, and stem move from an exploded view into one complete switch as the
        page scrolls.
      </desc>
      <g className="switch-base">
        <path d="M166 412h268l46 172H120Z" fill="#242c30" stroke="#b8bbb4" strokeWidth="2" />
        <path d="M182 442h236l20 98H162Z" fill="#111619" stroke="#596164" strokeWidth="2" />
        <path d="M216 540v66m168-66v66" stroke="#d6a457" strokeWidth="12" />
        <path d="M120 584h360" stroke="#697174" strokeWidth="3" />
      </g>
      <g className="switch-spring" fill="none" stroke="#d7d8d0" strokeWidth="7">
        <ellipse cx="300" cy="360" rx="75" ry="16" />
        <ellipse cx="300" cy="384" rx="75" ry="16" />
        <ellipse cx="300" cy="408" rx="75" ry="16" />
        <ellipse cx="300" cy="432" rx="75" ry="16" />
        <ellipse cx="300" cy="456" rx="75" ry="16" />
        <ellipse cx="300" cy="480" rx="75" ry="16" />
      </g>
      <g className="switch-stem">
        <path
          d="M274 264h52v74h62v52h-62v102h-52V390h-62v-52h62Z"
          fill="#e5a044"
          stroke="#ffd898"
          strokeWidth="2"
        />
        <path d="M256 490h88l22 44H234Z" fill="#b56c24" />
      </g>
      <g className="switch-housing">
        <path
          d="M176 174h248l42 86-34 202H168l-34-202Z"
          fill="#d7ddd8"
          fillOpacity=".12"
          stroke="#e2e4dc"
          strokeWidth="3"
        />
        <path d="M176 174h248l42 86H134Z" fill="#9ba4a3" fillOpacity=".18" />
        <path d="M134 260h332M168 462h264" stroke="#e2e4dc" strokeOpacity=".7" strokeWidth="3" />
        <path d="M152 230h296" stroke="#ffffff" strokeOpacity=".3" strokeWidth="2" />
      </g>
      <g className="switch-labels" fill="#bfc2bb" fontSize="15" fontWeight="650">
        <path d="M430 205h76" stroke="#828b8d" strokeWidth="1" />
        <text x="518" y="211">HOUSING</text>
        <path d="M390 345h116" stroke="#828b8d" strokeWidth="1" />
        <text x="518" y="351">STEM</text>
        <path d="M378 484h128" stroke="#828b8d" strokeWidth="1" />
        <text x="518" y="490">SPRING</text>
      </g>
    </svg>
  );
}

const waveformPath =
  'M0 150H184c18 0 18-4 28-4s12 98 24 98 16-206 30-206 18 262 34 262 18-320 36-320 20 368 38 368 20-284 38-284 18 214 34 214 18-156 34-156 18 98 32 98 16-64 30-64 16 92 30 92 18-142 32-142 18 174 34 174 18-126 32-126 16 76 30 76 16-44 28-44 14 24 26 24 14-12 26-12h80';

function Waveform({ replay }: { replay: number }) {
  return (
    <svg
      key={replay}
      className="waveform is-visible"
      viewBox="0 0 1000 380"
      role="img"
      aria-label="Synthetic waveform of one keystroke: silence, a sharp transient, then a short decay"
    >
      <path d="M0 150h1000" stroke="#4b5151" strokeWidth="1" strokeDasharray="2 10" />
      <path
        className="waveform-trace"
        pathLength="1"
        d={waveformPath}
        fill="none"
        stroke="#e5a044"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function useSwitchProgress(sectionRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let frame: number | null = null;

    const update = () => {
      frame = null;
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, rect.height - window.innerHeight);
      const progress = reducedMotion ? 1 : Math.min(1, Math.max(0, -rect.top / travel));
      section.style.setProperty('--stem-shift', `${-150 * (1 - progress)}px`);
      section.style.setProperty('--housing-shift', `${-85 * (1 - progress)}px`);
      section.style.setProperty('--spring-scale', String(0.55 + progress * 0.45));
      section.style.setProperty('--assembly-opacity', String(0.38 + progress * 0.62));
    };

    const schedule = () => {
      if (frame === null) frame = window.requestAnimationFrame(update);
    };

    update();
    if (!reducedMotion) {
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    }

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [sectionRef]);
}

export function ForgePage() {
  const switchRef = useRef<HTMLElement>(null);
  const soundRef = useRef<HTMLElement>(null);
  const [soundVisible, setSoundVisible] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );
  const [waveReplay, setWaveReplay] = useState(0);
  const [prototypeAcknowledged, setPrototypeAcknowledged] = useState(false);

  useSwitchProgress(switchRef);

  useEffect(() => {
    const section = soundRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSoundVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-nav">
        <a className="wordmark" href="#top" aria-label="Forge home">
          Forge
        </a>
        <a className="nav-preorder" href="#preorder">
          Preorder
        </a>
      </header>

      <main id="main">
        <section className="hero" id="top" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">One piece. Every keystroke.</h1>
            <p>A compact aluminum keyboard, made to be examined.</p>
          </div>
          <div className="hero-object">
            <img
              className="keyboard-photo"
              src="/images/forge-board-1920.webp"
              srcSet="/images/forge-board-960.webp 960w, /images/forge-board-1920.webp 1920w"
              sizes="(max-width: 620px) 155vw, (max-width: 900px) 130vw, 1180px"
              width="1920"
              height="1007"
              alt="Representative compact aluminum mechanical keyboard with sculpted gray and blue keycaps"
              fetchPriority="high"
              decoding="async"
            />
          </div>
        </section>

        <section className="unibody" aria-labelledby="unibody-title">
          <div className="section-copy">
            <h2 id="unibody-title">One case. No split line.</h2>
            <p>
              One continuous piece of aluminum gives the small layout its mass. The edge turns
              under without a seam interrupting it.
            </p>
          </div>
          <img
            className="unibody-edge"
            src="/images/forge-case-1920.webp"
            srcSet="/images/forge-case-960.webp 960w, /images/forge-case-1920.webp 1920w"
            sizes="(max-width: 900px) 110vw, 65vw"
            width="1920"
            height="585"
            alt="Representative close crop of the compact keyboard's continuous aluminum case and front edge"
            loading="lazy"
            decoding="async"
          />
        </section>

        <section className="keycap" aria-labelledby="keycap-title">
          <div className="section-copy">
            <h2 id="keycap-title">The shape under your fingertip.</h2>
            <p>
              A dished top centers the press. A crisp legend catches the lamp. The gap to the next
              cap stays deliberate.
            </p>
          </div>
          <img
            className="keycap-macro"
            src="/images/forge-keycap-1200.webp"
            srcSet="/images/forge-keycap-720.webp 720w, /images/forge-keycap-1200.webp 1200w"
            sizes="(max-width: 900px) 110vw, 620px"
            width="1200"
            height="1409"
            alt="Representative macro of a dished keycap, its legend, and the gaps to neighboring caps"
            loading="lazy"
            decoding="async"
          />
        </section>

        <section className="switch" ref={switchRef} aria-labelledby="switch-title-heading">
          <div className="switch-sticky">
            <div className="section-copy">
              <h2 id="switch-title-heading">See the press come together.</h2>
              <p>
                Housing, spring, stem. Three parts align into one visible mechanism as you move
                through the chapter.
              </p>
              <span className="motion-note">Scroll to complete the assembly</span>
            </div>
            <SwitchDiagram />
          </div>
        </section>

        <section className="sound" ref={soundRef} aria-labelledby="sound-title">
          <div className="section-copy">
            <h2 id="sound-title">One press. A visible signature.</h2>
            <p>Quiet before it. A sharp transient. Then the trace settles.</p>
          </div>
          <div className="sound-stage">
            {soundVisible ? <Waveform replay={waveReplay} /> : <div className="waveform-rest" />}
          </div>
          <div className="sound-actions">
            <span>Synthetic trace · no audio recorded</span>
            <button type="button" onClick={() => setWaveReplay((value) => value + 1)}>
              Draw it again
            </button>
          </div>
        </section>

        <section className="specs" aria-labelledby="specs-title">
          <div className="specs-heading">
            <h2 id="specs-title">The short version.</h2>
            <p>Illustrative specifications for a fictional product. Not production data.</p>
          </div>
          <dl className="spec-grid">
            <div>
              <dt>Layout</dt>
              <dd>60%</dd>
            </div>
            <div>
              <dt>Case</dt>
              <dd>One-piece aluminum</dd>
            </div>
            <div>
              <dt>Plate</dt>
              <dd>Aluminum / brass</dd>
            </div>
            <div>
              <dt>Switches</dt>
              <dd>Linear / tactile</dd>
            </div>
            <div>
              <dt>Weight</dt>
              <dd>1.6 kg / 1.8 kg</dd>
            </div>
            <div>
              <dt>Connection</dt>
              <dd>USB-C</dd>
            </div>
          </dl>
        </section>

        <section className="compare" aria-labelledby="compare-title">
          <div className="compare-heading">
            <h2 id="compare-title">Same frame. Different feel.</h2>
            <p>Two material choices. Nothing else to decode.</p>
          </div>
          <div className="model-grid">
            <article className="model model-forge">
              <h3>Forge</h3>
              <div className="material-sample" aria-label="Aluminum plate material sample" />
              <dl>
                <div>
                  <dt>Plate</dt>
                  <dd>Aluminum</dd>
                </div>
                <div>
                  <dt>Switch</dt>
                  <dd>Linear</dd>
                </div>
                <div>
                  <dt>Feel</dt>
                  <dd>One smooth, uninterrupted press</dd>
                </div>
              </dl>
            </article>
            <article className="model model-s">
              <h3>Forge S</h3>
              <div className="material-sample" aria-label="Brass plate material sample" />
              <dl>
                <div>
                  <dt>Plate</dt>
                  <dd>Brass</dd>
                </div>
                <div>
                  <dt>Switch</dt>
                  <dd>Tactile</dd>
                </div>
                <div>
                  <dt>Feel</dt>
                  <dd>A defined bump partway through</dd>
                </div>
              </dl>
            </article>
          </div>
        </section>

        <section className="preorder" id="preorder" aria-labelledby="preorder-title">
          <div>
            <h2 id="preorder-title">Make room for one good board.</h2>
            <p id="prototype-note">
              This is a prototype page, not a store. The control demonstrates a preorder moment;
              it does not reserve, submit, or charge anything.
            </p>
            <button
              className="prototype-button"
              type="button"
              aria-describedby="prototype-note"
              onClick={() => setPrototypeAcknowledged(true)}
            >
              Prototype preorder
            </button>
            <output className="prototype-status">
              {prototypeAcknowledged ? 'Prototype only. Nothing was submitted.' : ''}
            </output>
          </div>
          <footer>
            <span>Forge</span>
            <span>A fictional compact keyboard study</span>
            <span className="photo-credits">
              Open-license object studies:{' '}
              <a href="https://commons.wikimedia.org/wiki/File:Pok3r_keyboard_with_custom_keycabs_(42839323381).jpg">
                Thomas Vogt
              </a>{' '}
              (<a href="https://creativecommons.org/licenses/by-sa/2.0/">CC BY-SA 2.0</a>) and{' '}
              <a href="https://commons.wikimedia.org/wiki/File:Computer_Keyboard_Macro.jpg">
                Joseph L Ridgway II
              </a>{' '}
              (<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>).
              Cropped, masked, and color graded; adaptations retain those licenses.
            </span>
          </footer>
        </section>
      </main>
    </>
  );
}
