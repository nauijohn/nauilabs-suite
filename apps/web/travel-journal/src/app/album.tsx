import { useState } from 'react';
import {
  displayDate,
  photoCount,
  tripPath,
  type Album as AlbumData,
} from './journal';
import { Brand, Icon } from './ui';

export function AlbumView({
  album,
  draftId,
}: {
  album: AlbumData;
  draftId?: string;
}) {
  const [cover, ...photos] = album.photos;
  const [fullscreenError, setFullscreenError] = useState('');
  const details = [album.place, displayDate(album.date)]
    .filter(Boolean)
    .join(' · ');

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setFullscreenError('');
    } catch {
      setFullscreenError('Full-screen mode is unavailable in this browser.');
    }
  }

  return (
    <main className="album" id="top">
      <header className="album-bar">
        {draftId ? (
          <a className="button button-glass" href={tripPath(draftId)}>
            <Icon name="back" /> Back to story
          </a>
        ) : (
          <Brand />
        )}
        {document.fullscreenEnabled && (
          <button
            className="icon-button album-fullscreen"
            type="button"
            title="Toggle full screen"
            aria-label="Toggle full screen"
            onClick={() => void toggleFullscreen()}
          >
            <Icon name="expand" />
          </button>
        )}
      </header>
      {fullscreenError && (
        <output className="fullscreen-message">{fullscreenError}</output>
      )}
      <section className="album-cover" aria-labelledby="album-title">
        {cover && <img src={cover.src} alt={cover.alt} fetchPriority="high" />}
        <div className="album-title">
          {details && <p className="eyebrow">{details}</p>}
          <h1 id="album-title">{album.title}</h1>
          <a href="#album-story" className="album-scroll">
            {photoCount(album.photos.length)} <Icon name="down" size={17} />
          </a>
        </div>
      </section>
      <section className="album-story" id="album-story" aria-label="Trip story">
        {album.story && <p className="album-prose">{album.story}</p>}
        {cover?.note && <p className="cover-note">{cover.note}</p>}
        {!album.story && !cover?.note && (
          <p className="cover-note">{photoCount(album.photos.length)}</p>
        )}
      </section>
      {photos.map((photo) => (
        <figure className="album-frame" key={photo.id}>
          <img src={photo.src} alt={photo.alt} loading="lazy" />
          {photo.note && <figcaption>{photo.note}</figcaption>}
        </figure>
      ))}
      <footer className="album-footer">
        <Brand />
        <a href="#top">
          Back to top <Icon name="up" size={16} />
        </a>
      </footer>
    </main>
  );
}
