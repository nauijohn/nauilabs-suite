import { useState, type FormEvent } from 'react';
import { VesperScene, type SceneView } from './scene';
import { usePrefersReducedMotion, useReveal } from './use-scene';

interface ChapterProps {
  view: SceneView;
  lit: boolean;
  eyebrow: string;
  title: string;
  copy: string;
  id: string;
  reducedMotion: boolean;
}

function Chapter({
  view,
  lit,
  eyebrow,
  title,
  copy,
  id,
  reducedMotion,
}: ChapterProps) {
  const { ref, inView } = useReveal<HTMLElement>(reducedMotion);
  const titleId = `${id}-title`;
  return (
    <section
      ref={ref}
      id={id}
      aria-labelledby={titleId}
      className={`chapter ${inView ? 'is-revealed' : ''}`}
    >
      <figure className="chapter-visual">
        <VesperScene view={view} lit={lit} labelledBy={titleId} />
      </figure>
      <div className="chapter-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={titleId}>{title}</h2>
        <p>{copy}</p>
      </div>
    </section>
  );
}

function ViewingForm() {
  const [status, setStatus] = useState<'idle' | 'error' | 'done'>('idle');
  const [reference, setReference] = useState('');

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setStatus('error');
      return;
    }
    // Demo only: nothing is sent anywhere. The reference is generated locally.
    setReference(
      `VA-${Math.abs(
        Array.from(name + email).reduce(
          (hash, char) => (hash * 31 + char.charCodeAt(0)) | 0,
          7,
        ),
      )
        .toString(16)
        .slice(0, 6)
        .toUpperCase()}`,
    );
    setStatus('done');
  }

  return (
    <section id="viewing" aria-labelledby="viewing-title" className="viewing">
      <p className="eyebrow">By appointment</p>
      <h2 id="viewing-title">Request a private viewing</h2>
      <p>
        Vesper No. I is shown by candlelight hours, one party at a time. Leave
        your details and the atelier will prepare a demonstration of the piece
        in both its daylight and illuminated states.
      </p>
      {status === 'done' ? (
        <div className="viewing-confirmation" aria-live="polite" tabIndex={-1}>
          <h3>Your request is noted</h3>
          <p>
            Reference <strong>{reference}</strong>. This is a fictional studio
            concept — your details were never transmitted and no viewing will be
            scheduled. Thank you for stepping into the room.
          </p>
          <button
            type="button"
            className="button-secondary"
            onClick={() => setStatus('idle')}
          >
            Make another request
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="viewing-name">Name</label>
            <input id="viewing-name" name="name" type="text" required />
          </div>
          <div className="field">
            <label htmlFor="viewing-email">Email</label>
            <input
              id="viewing-email"
              name="email"
              type="email"
              required
              aria-describedby={
                status === 'error' ? 'viewing-error' : undefined
              }
            />
          </div>
          <div className="field">
            <label htmlFor="viewing-city">Preferred city</label>
            <select id="viewing-city" name="city" defaultValue="Melbourne">
              <option>Melbourne</option>
              <option>Sydney</option>
              <option>London</option>
              <option>New York</option>
            </select>
          </div>
          {status === 'error' && (
            <p id="viewing-error" className="form-error" role="alert">
              Please provide your name and a valid email address.
            </p>
          )}
          <button type="submit" className="button-primary">
            Request a private viewing
          </button>
          <p className="form-note">
            Demonstration only — this form stores nothing and sends nothing.
          </p>
        </form>
      )}
    </section>
  );
}

export function App() {
  const [lit, setLit] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className={`atelier ${lit ? 'is-lit' : 'is-day'}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <p className="brand">Vesper Atelier</p>
        <nav aria-label="Chapters">
          <a href="#room">Room</a>
          <a href="#folds">Details</a>
          <a href="#scale">Scale</a>
          <a href="#viewing">Viewing</a>
        </nav>
        <fieldset className="light-toggle" aria-label="Scene lighting">
          <button
            type="button"
            aria-pressed={!lit}
            className={!lit ? 'is-active' : ''}
            onClick={() => setLit(false)}
          >
            Daylight
          </button>
          <button
            type="button"
            aria-pressed={lit}
            className={lit ? 'is-active' : ''}
            onClick={() => setLit(true)}
          >
            Illuminated
          </button>
        </fieldset>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <VesperScene view="room" lit={lit} labelledBy="hero-title" />
          <div className="hero-copy">
            <p className="eyebrow">Vesper Atelier presents</p>
            <h1 id="hero-title">Vesper No. I</h1>
            <p>
              A sculptural chandelier of folded amber glass and sculpted bronze,
              made to hold a room the way a held breath holds a theatre.
            </p>
          </div>
        </section>

        <Chapter
          id="room"
          view="reveal"
          lit={lit}
          reducedMotion={reducedMotion}
          eyebrow="The reveal"
          title="Dusk, switched on"
          copy="Seen floor-to-ceiling in an oxblood room, the piece wakes slowly: light climbs the folded glass, gathers in the bronze, and spills across the ceiling in long amber reflections."
        />

        <Chapter
          id="folds"
          view="folds"
          lit={lit}
          reducedMotion={reducedMotion}
          eyebrow="The object"
          title="Amber folds, bronze joins"
          copy="Each blade of glass is folded by hand so the pleat catches light along a single edge. The bronze is cast dark and left unpolished at the joins, where the making is allowed to show."
        />

        <Chapter
          id="scale"
          view="scale"
          lit={lit}
          reducedMotion={reducedMotion}
          eyebrow="In situ"
          title="Above the table"
          copy="At full scale it hangs low over a dining table — architecture above, ceremony below. One idea, carried from ceiling to place setting."
        />

        <ViewingForm />
      </main>

      <footer className="site-footer">
        <p>
          Vesper Atelier is a fictional studio concept. Vesper No. I, its room,
          and its light are an original rendering created for this
          demonstration.
        </p>
      </footer>
    </div>
  );
}

export default App;
