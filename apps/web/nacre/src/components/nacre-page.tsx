import { useEffect } from 'react';
import { SurfaceCanvas } from './surface-canvas';
import silkUrl from '../assets/photos/silk.webp';
import interferenceUrl from '../assets/photos/interference.webp';
import flowUrl from '../assets/photos/flow.webp';
import oxideUrl from '../assets/photos/oxide.webp';
import attributionUrl from '../../ATTRIBUTION.md?url';

const surfaces = [
  {
    number: '01',
    name: 'SILK',
    heading: 'Fabric without polygons.',
    body: 'A signed-distance weave folded by three forces: weight, wind and your pointer. Pull the surface and it remembers the tension.',
    hint: 'Drag to pull the silk',
    caption: 'ANISOTROPIC SHEEN · LIVE POINTER WARP',
    kind: 'silk' as const,
    label: 'Live silk surface. Drag to warp the silk field and release to let it settle.',
    layout: 'split',
  },
  {
    number: '02',
    name: 'FILM',
    heading: 'Iridescence, derived — not painted.',
    body: 'Interference colours are computed from film thickness and viewing angle, so the spectrum shifts as the surface turns. No gradient images.',
    hint: 'Move to tilt the light',
    caption: 'THIN-FILM INTERFERENCE · SPECTRAL PALETTE',
    kind: 'film' as const,
    label: 'Live thin-film surface. Move the pointer to tilt the light through the film.',
    layout: 'wide',
  },
  {
    number: '03',
    name: 'GLASS',
    heading: 'Refraction with real separation.',
    body: 'A photographic plate bends through a live lens. Red, green and blue take different paths, so every edge splits into spectrum.',
    hint: 'Drag the lens',
    caption: 'DISPERSION · RGBA REFRACTION PASS',
    kind: 'glass' as const,
    label: 'Live refractive glass over a photographic plate. Drag the lens to separate the colours.',
    textureUrl: interferenceUrl,
    layout: 'reverse',
  },
  {
    number: '04',
    name: 'TYPE',
    heading: 'Letters that feel the surface.',
    body: 'Type is set to an atlas and sampled like any other material. Drag across the word and the ink ripples like liquid, then settles.',
    hint: 'Drag across the word',
    caption: 'SDF-INSPIRED ATLAS · LIVE DISPLACEMENT',
    kind: 'type' as const,
    label: 'Live Nacre text atlas. Drag across the word to ripple the letterforms.',
    layout: 'wide',
  },
];

const plates = [
  {
    title: 'SILK',
    creator: 'Rawpixel',
    license: 'CC0 1.0',
    url: silkUrl,
    source:
      'https://www.rawpixel.com/image/5904541/photo-image-background-texture-public-domain',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    title: 'INTERFERENCE',
    creator: 'Karl Gaff',
    license: 'CC BY 4.0',
    url: interferenceUrl,
    source: 'https://commons.wikimedia.org/wiki/File:Lipid_Islands_on_Soap_Bubble.jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
  },
  {
    title: 'FLOW',
    creator: 'Smouss',
    license: 'CC BY 4.0',
    url: flowUrl,
    source: 'https://commons.wikimedia.org/wiki/File:Soap_Film_3.jpg',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0',
  },
  {
    title: 'OXIDE',
    creator: 'Infinirivative',
    license: 'CC BY 4.0',
    url: oxideUrl,
    source: 'https://commons.wikimedia.org/w/index.php?curid=84474512',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
];

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.25]">
      <path d="M3 10h13M11 5l5 5-5 5" />
    </svg>
  );
}

function Action({ children }: { children: string }) {
  return (
    <a href="#surfaces" className="action-primary group">
      <span>{children}</span>
      <Arrow />
    </a>
  );
}

function SurfaceChapter({ surface }: { surface: (typeof surfaces)[number] }) {
  return (
    <article className="surface-chapter" data-layout={surface.layout} data-reveal>
      <div className="surface-copy">
        <p className="eyebrow">{surface.number} — {surface.name}</p>
        <h3>{surface.heading}</h3>
        <p className="body-copy">{surface.body}</p>
      </div>
      <figure className="surface-figure">
        <div className="canvas-frame">
          <SurfaceCanvas
            kind={surface.kind}
            label={surface.label}
            textureUrl={surface.textureUrl}
          />
          <span className="canvas-index" aria-hidden="true">N / {surface.number}</span>
        </div>
        <figcaption>
          <span>{surface.hint}</span>
          <span>{surface.caption}</span>
        </figcaption>
      </figure>
    </article>
  );
}

export function NacrePage() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      elements.forEach((element) => element.setAttribute('data-visible', 'true'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="topbar">
        <a href="#top" className="wordmark" aria-label="Nacre, back to top">Nacre</a>
        <nav aria-label="Primary navigation" className="nav-links">
          <a href="#surfaces">Surfaces</a>
          <a href="#plates">Plates</a>
          <a href="#craft">Craft</a>
        </nav>
        <a href="#surfaces" className="nav-action">Explore the surfaces</a>
      </header>

      <main id="main">
        <section id="top" className="hero" aria-labelledby="hero-title">
          <SurfaceCanvas
            kind="hero"
            label="Live silk field. Drag to warp the silk field with your pointer."
            className="hero-canvas"
          />
          <div className="hero-shade" aria-hidden="true" />
          <div className="hero-content page-gutter">
            <p className="eyebrow hero-eyebrow">REAL-TIME SURFACE ENGINE</p>
            <h1 id="hero-title">Surfaces that <em>answer</em><br />{' '}to light.</h1>
            <p className="hero-sub">Nacre renders silk, film, glass and type live in the browser — no video, no frames, just math and light.</p>
            <div className="hero-actions">
              <Action>Explore the surfaces</Action>
              <a href="#craft" className="text-link">Read the craft <span aria-hidden="true">↘</span></a>
            </div>
          </div>
          <div className="hero-hint page-gutter">
            <span className="hint-line" aria-hidden="true" />
            <span>Drag to warp the field</span>
            <span className="hero-coordinate" aria-hidden="true">X 0.58 / Y 0.48</span>
          </div>
        </section>

        <section id="claim" className="claim page-gutter" data-reveal>
          <p className="eyebrow">LIVE / EVERY FRAME</p>
          <div className="claim-grid">
            <h2>Rendered, <em>not recorded.</em></h2>
            <p className="body-copy">Every surface on this page is computed frame by frame in your browser. Pull the fabric, tilt the light, drag the lens — the surface answers in real time.</p>
          </div>
          <p className="technical-strip">WebGL2 <span>·</span> GLSL ES 3.00 <span>·</span> zero video bytes <span>·</span> 60 fps target</p>
        </section>

        <section id="surfaces" className="surfaces page-gutter" aria-label="Interactive surfaces">
          <div className="section-intro" data-reveal>
            <p className="eyebrow">FOUR STUDIES IN RESPONSE</p>
            <h2>Light, given<br />{' '}<em>a material.</em></h2>
          </div>
          {surfaces.map((surface) => <SurfaceChapter key={surface.name} surface={surface} />)}
        </section>

        <section id="plates" className="plates page-gutter" data-reveal>
          <div className="plates-heading">
            <div>
              <p className="eyebrow">THE SOURCE / 04 PLATES</p>
              <h2>Source <em>plates.</em></h2>
            </div>
            <p className="body-copy">Four material studies behind the surfaces. Each is a real photograph, processed live — press and drag to bend it.</p>
          </div>
          <div className="plate-grid">
            {plates.map((plate, index) => (
              <figure className="plate" key={plate.title}>
                <div className="plate-canvas-wrap">
                  <SurfaceCanvas
                    kind="plate"
                    textureUrl={plate.url}
                    plateIndex={index}
                    label={`${plate.title} photographic plate. Press and drag to ripple the photograph.`}
                  />
                  <span className="plate-number" aria-hidden="true">P.0{index + 1}</span>
                </div>
                <figcaption>
                  <span>{plate.title} — <a href={plate.source} target="_blank" rel="noreferrer">{plate.creator}</a></span>
                  <a href={plate.licenseUrl} target="_blank" rel="noreferrer">{plate.license}</a>
                </figcaption>
              </figure>
            ))}
          </div>
          <a href={attributionUrl} className="text-link attribution-link" target="_blank" rel="noreferrer">Full plate credits / ATTRIBUTION.md <Arrow /></a>
        </section>

        <section id="craft" className="craft page-gutter" data-reveal>
          <div className="craft-heading">
            <p className="eyebrow">THE CRAFT / SMALL CONTRACTS</p>
            <h2>One material,<br />{' '}<em>written once.</em></h2>
            <p className="body-copy">Each surface is a small fragment shader with the same contract: a canvas, a pointer, and a clock. Mount it, size it, pause it when it leaves the screen.</p>
          </div>
          <div className="craft-grid">
            <div>
              <div className="code-block">
                <div className="code-topline"><span>SURFACE.TS</span><span>GLSL / WEBGL2</span></div>
                <pre><code><span className="code-muted">import</span> {'{ mount }'} <span className="code-muted">from</span> <span className="code-accent">'@nacre/core'</span>;{`\n\n`}mount(<span className="code-accent">'#hero'</span>, {'{'}{`\n`}  surface: <span className="code-accent">'silk'</span>,{`\n`}  light: <span className="code-value">0.82</span>,{`\n`}  drag: <span className="code-accent">'warp'</span>,{`\n`}  fpsCap: <span className="code-value">60</span>,{`\n`}{'}'});</code></pre>
              </div>
              <p className="code-note">API shown is synthetic — Nacre is a fictional product.</p>
            </div>
            <dl className="craft-facts">
              {['WebGL2 · GLSL ES 3.00', 'Zero video files', 'Pauses off-screen', 'Respects reduced motion', 'DPR capped at 2', 'No runtime network requests'].map((fact, index) => (
                <div key={fact}><dt>0{index + 1}</dt><dd>{fact}</dd></div>
              ))}
            </dl>
          </div>
        </section>

        <section className="close page-gutter" data-reveal>
          <p className="eyebrow">YOUR NEXT INTERFACE / LIVE</p>
          <h2>Bring light to<br />{' '}<em>your interface.</em></h2>
          <div className="close-actions">
            <Action>Explore the surfaces</Action>
            <a href="#top" className="text-link">Back to top <span aria-hidden="true">↑</span></a>
          </div>
        </section>
      </main>

      <footer className="footer page-gutter">
        <div className="footer-statement">
          <a href="#top" className="wordmark">Nacre</a>
          <p>Nacre is a fictional product, built as a live portfolio demo by NauiLabs.</p>
        </div>
        <p className="footer-attribution">Plates: see <a href={attributionUrl} target="_blank" rel="noreferrer">ATTRIBUTION.md</a>. Photography by <a href={plates[0].source} target="_blank" rel="noreferrer">Rawpixel</a> (<a href={plates[0].licenseUrl} target="_blank" rel="noreferrer">CC0</a>), <a href={plates[1].source} target="_blank" rel="noreferrer">Karl Gaff</a>, <a href={plates[2].source} target="_blank" rel="noreferrer">Smouss</a>, and <a href={plates[3].source} target="_blank" rel="noreferrer">Infinirivative</a> (<a href={plates[1].licenseUrl} target="_blank" rel="noreferrer">CC BY 4.0</a>). WebP derivatives.</p>
        <p className="footer-mark">N / NAUILABS<br />{' '}REAL-TIME / 2026</p>
      </footer>
    </>
  );
}
