import { useEffect, useRef, useState } from 'react';
import { saveTrip } from './drafts';
import { importPhoto } from './import-photo';
import {
  albumFrom,
  isTripDate,
  limits,
  MAX_PHOTOS,
  MAX_UPLOAD_BYTES,
  movePhoto,
  photoCount,
  tripPath,
  type Album,
  type Photo,
  type Trip,
} from './journal';
import { Header, Icon } from './ui';

function ShareDialog({
  dialog,
  publish,
}: {
  dialog: React.RefObject<HTMLDialogElement | null>;
  publish: () => Promise<Album>;
}) {
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function createLink() {
    setBusy(true);
    setError('');
    try {
      const album = await publish();
      const response = await fetch('/api/albums', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(album),
      });
      const result = (await response.json()) as {
        path?: string;
        message?: string;
      };
      if (!response.ok || !result.path) {
        throw new Error(result.message || 'The album couldn’t be published.');
      }
      setLink(new URL(result.path, window.location.origin).href);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'The album couldn’t be published.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setError('');
    } catch {
      document.querySelector<HTMLInputElement>('#share-link')?.select();
      setError('Copy the selected URL to share it.');
    }
  }

  function clear() {
    if (busy) return;
    setLink('');
    setError('');
    setCopied(false);
  }

  return (
    <dialog
      className="share-dialog"
      ref={dialog}
      aria-labelledby="share-title"
      onCancel={(event) => {
        if (busy) event.preventDefault();
      }}
      onClose={clear}
    >
      <div className="dialog-header">
        <h2 id="share-title">Share album</h2>
        <button
          className="icon-button"
          type="button"
          aria-label="Close sharing"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <p>
        Anyone with the link can view this copy of your album, including its
        story and photo notes.
      </p>
      {link ? (
        <div className="share-result">
          <label htmlFor="share-link">Album link</label>
          <input
            id="share-link"
            value={link}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="share-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={() => void copyLink()}
            >
              <Icon name="copy" size={16} /> {copied ? 'Copied' : 'Copy link'}
            </button>
            <a
              className="button button-secondary"
              href={link}
              target="_blank"
              rel="noreferrer"
            >
              Open album <Icon name="diagonal" size={16} />
            </a>
          </div>
        </div>
      ) : (
        <button
          type="button"
          className="button button-primary"
          disabled={busy}
          onClick={() => void createLink()}
        >
          {busy ? 'Publishing…' : 'Publish album'}
        </button>
      )}
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
    </dialog>
  );
}

export function Editor({
  initialTrip,
  isNew,
}: {
  initialTrip: Trip;
  isNew: boolean;
}) {
  const [trip, setTrip] = useState(initialTrip);
  const [savedTrip, setSavedTrip] = useState<Trip | null>(
    isNew ? null : initialTrip,
  );
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [dragged, setDragged] = useState('');
  const [dropTarget, setDropTarget] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const savedVersion = useRef(savedTrip);
  const busy = saving || importing;
  const dirty =
    trip !== savedTrip &&
    (!isNew || savedTrip !== null || trip !== initialTrip);

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (savedVersion.current === trip) return;
      event.preventDefault();
      event.returnValue = true;
    }
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, trip]);

  async function persist() {
    if (savedVersion.current === trip) return true;
    if (trip.date && !isTripDate(trip.date)) {
      setError('Choose a date with a four-digit year.');
      return false;
    }
    setSaving(true);
    setError('');
    try {
      await saveTrip(trip);
      savedVersion.current = trip;
      setSavedTrip(trip);
      if (window.location.pathname === '/trips/new') {
        window.history.replaceState(null, '', tripPath(trip.id));
      }
      return true;
    } catch {
      setError(
        'This browser couldn’t save your draft. Try freeing some storage and saving again.',
      );
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function preview() {
    if (await persist()) window.location.assign(tripPath(trip.id, true));
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length || busy) return;
    const room = MAX_PHOTOS - trip.photos.length;
    const total = files.length;
    const selection = Array.from(files).slice(0, room);
    const photos: Photo[] = [];
    let skipped = 0;
    setImporting(true);
    setImportMessage('');
    try {
      for (const file of selection) {
        if (
          file.size > MAX_UPLOAD_BYTES ||
          (file.type && !file.type.startsWith('image/'))
        ) {
          skipped++;
          continue;
        }
        try {
          photos.push(await importPhoto(file));
        } catch {
          skipped++;
        }
      }
      if (photos.length)
        setTrip((current) => ({
          ...current,
          photos: [...current.photos, ...photos],
        }));
      const messages = [];
      if (photos.length) messages.push(`Added ${photoCount(photos.length)}.`);
      if (skipped)
        messages.push(
          `Couldn’t import ${photoCount(skipped)}. Try JPEG, PNG, or WebP under 30 MB.`,
        );
      if (selection.length < total)
        messages.push(`Trips can hold up to ${MAX_PHOTOS} photos.`);
      setImportMessage(messages.join(' '));
    } finally {
      setImporting(false);
    }
  }

  function updatePhoto(id: string, update: Partial<Photo>) {
    setTrip((value) => ({
      ...value,
      photos: value.photos.map((photo) =>
        photo.id === id ? { ...photo, ...update } : photo,
      ),
    }));
  }

  function reorder(source: string, target: string) {
    if (!source || source === target) return;
    setTrip((value) => ({
      ...value,
      photos: movePhoto(value.photos, source, target),
    }));
    setImportMessage('Photo order updated.');
  }

  return (
    <>
      <Header>
        <a className="button button-secondary" href="/">
          <Icon name="back" size={16} /> Trip library
        </a>
      </Header>
      <main className="shell editor">
        <div className="editor-heading">
          <div>
            <p className="eyebrow">Story editor</p>
            <h1>{trip.title.trim() || 'New trip'}</h1>
          </div>
          <div className="editor-actions">
            <button
              className="button button-secondary"
              type="button"
              disabled={busy || !trip.photos.length}
              onClick={() => void preview()}
            >
              Preview <Icon name="diagonal" size={16} />
            </button>
            <button
              className="button button-secondary"
              type="button"
              disabled={busy || !trip.photos.length}
              onClick={() => dialog.current?.showModal()}
            >
              <Icon name="share" size={16} /> Share
            </button>
            <button
              className="button button-primary"
              type="button"
              disabled={busy || savedTrip === trip}
              onClick={() => void persist()}
            >
              {saving ? 'Saving…' : 'Save trip'}
            </button>
          </div>
        </div>
        <output className="save-status">
          {dirty
            ? 'Unsaved changes'
            : savedTrip
              ? 'Saved on this browser'
              : 'Add your trip details to get started.'}
        </output>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
        <div className="editor-grid">
          <section className="details" aria-labelledby="trip-details">
            <h2 id="trip-details">Trip details</h2>
            <fieldset disabled={saving}>
              <label>
                Trip title
                <input
                  maxLength={limits.title}
                  placeholder="Days in the Dolomites"
                  value={trip.title}
                  onChange={(event) =>
                    setTrip({ ...trip, title: event.target.value })
                  }
                />
              </label>
              <label>
                Destination
                <input
                  maxLength={limits.place}
                  placeholder="City, region, or country"
                  value={trip.place}
                  onChange={(event) =>
                    setTrip({ ...trip, place: event.target.value })
                  }
                />
              </label>
              <label>
                Trip date
                <input
                  type="date"
                  max="9999-12-31"
                  value={trip.date}
                  onChange={(event) =>
                    setTrip({ ...trip, date: event.target.value })
                  }
                />
              </label>
              <label>
                Story notes
                <textarea
                  rows={6}
                  maxLength={limits.story}
                  placeholder="What do you remember about this place?"
                  value={trip.story}
                  onChange={(event) =>
                    setTrip({ ...trip, story: event.target.value })
                  }
                />
              </label>
            </fieldset>
          </section>
          <section className="photo-editor" aria-labelledby="trip-photos">
            <div className="photo-heading">
              <div>
                <h2 id="trip-photos">Photographs</h2>
                <p>
                  {photoCount(trip.photos.length)}
                  {trip.photos.length > 0 && ' · First photo is the cover'}
                </p>
              </div>
              <input
                className="visually-hidden"
                aria-label="Choose photos"
                ref={input}
                type="file"
                accept="image/*"
                multiple
                tabIndex={-1}
                onChange={(event) => {
                  void addPhotos(event.currentTarget.files);
                  event.currentTarget.value = '';
                }}
              />
              <button
                className="button button-secondary"
                type="button"
                disabled={busy || trip.photos.length === MAX_PHOTOS}
                onClick={() => input.current?.click()}
              >
                <Icon name="plus" size={16} />{' '}
                {importing ? 'Importing…' : 'Import photos'}
              </button>
            </div>
            <output className="import-message">{importMessage}</output>
            {!trip.photos.length && (
              <div className="empty-photos">
                <Icon name="photo" size={30} />
                <p>Import photos to begin your album.</p>
              </div>
            )}
            <ol className="photo-list">
              {trip.photos.map((photo, index) => (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Move buttons provide keyboard and touch reordering.
                <li
                  key={photo.id}
                  className={dropTarget === photo.id ? 'drop-target' : ''}
                  onDragOver={(event) => {
                    if (!dragged || dragged === photo.id) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = 'move';
                    setDropTarget(photo.id);
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    reorder(dragged, photo.id);
                    setDragged('');
                    setDropTarget('');
                  }}
                >
                  <img
                    className="editor-thumb"
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                  />
                  <fieldset className="photo-fields" disabled={busy}>
                    <label>
                      Photo note
                      <textarea
                        rows={2}
                        maxLength={limits.note}
                        placeholder="Add a caption…"
                        value={photo.note}
                        onChange={(event) =>
                          updatePhoto(photo.id, { note: event.target.value })
                        }
                      />
                    </label>
                    <label>
                      Image description
                      <input
                        maxLength={limits.alt}
                        placeholder="Describe this photo for accessibility"
                        value={photo.alt}
                        onChange={(event) =>
                          updatePhoto(photo.id, { alt: event.target.value })
                        }
                      />
                    </label>
                  </fieldset>
                  <div className="photo-controls">
                    <span
                      className="grip"
                      aria-hidden="true"
                      draggable={!busy}
                      title="Drag to reorder"
                      onDragStart={(event) => {
                        event.dataTransfer.setData('text/plain', photo.id);
                        event.dataTransfer.effectAllowed = 'move';
                        setDragged(photo.id);
                      }}
                      onDragEnd={() => {
                        setDragged('');
                        setDropTarget('');
                      }}
                    >
                      <Icon name="grip" size={17} />
                    </span>
                    <button
                      type="button"
                      className="icon-button"
                      disabled={busy || index === 0}
                      title="Move photo up"
                      aria-label={`Move photo ${index + 1} up`}
                      onClick={() =>
                        reorder(photo.id, trip.photos[index - 1].id)
                      }
                    >
                      <Icon name="up" size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      disabled={busy || index === trip.photos.length - 1}
                      title="Move photo down"
                      aria-label={`Move photo ${index + 1} down`}
                      onClick={() =>
                        reorder(photo.id, trip.photos[index + 1].id)
                      }
                    >
                      <Icon name="down" size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-button remove-photo"
                      disabled={busy}
                      title="Remove photo"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => {
                        setTrip({
                          ...trip,
                          photos: trip.photos.filter(
                            ({ id }) => id !== photo.id,
                          ),
                        });
                        setImportMessage('Photo removed.');
                      }}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <ShareDialog
        dialog={dialog}
        publish={async () => {
          if (!(await persist()))
            throw new Error('Save the draft before publishing.');
          return albumFrom(trip);
        }}
      />
    </>
  );
}
