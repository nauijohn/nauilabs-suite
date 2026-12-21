import { useEffect, useState } from 'react';
import { AlbumView } from './album';
import { Credits } from './credits';
import { loadTrip, loadTrips } from './drafts';
import { Editor } from './editor';
import { albumFrom, newTrip, type Album, type Trip } from './journal';
import { Library } from './library';
import { Header, Notice } from './ui';

type Page =
  | { kind: 'credits' }
  | { kind: 'library'; trips: Trip[] }
  | { kind: 'editor'; trip: Trip; isNew: boolean }
  | { kind: 'album'; album: Album; draftId?: string }
  | { kind: 'error'; title: string; message: string };

const albumMissing: Page = {
  kind: 'error',
  title: 'Album not found',
  message:
    'Check that the link is complete and that the album is still available.',
};

async function resolvePage(path: string, signal: AbortSignal): Promise<Page> {
  if (path === '/photo-credits') return { kind: 'credits' };
  if (path === '/') return { kind: 'library', trips: await loadTrips() };
  if (path === '/trips/new')
    return { kind: 'editor', trip: newTrip(), isNew: true };

  const local = /^\/trips\/([a-z0-9-]+)(\/preview)?$/.exec(path);
  if (local) {
    const [, id, preview] = local;
    const trip = await loadTrip(id);
    if (!trip)
      return {
        kind: 'error',
        title: 'Trip not found',
        message: 'Draft trips are saved in the browser where you created them.',
      };
    if (preview) return { kind: 'album', album: albumFrom(trip), draftId: id };
    return { kind: 'editor', trip, isNew: false };
  }

  const shared = /^\/albums\/([a-f0-9]{32})$/.exec(path);
  if (shared) {
    try {
      const response = await fetch(`/api/albums/${shared[1]}`, { signal });
      if (response.status === 404) return albumMissing;
      if (!response.ok) throw new Error();
      return { kind: 'album', album: (await response.json()) as Album };
    } catch {
      return {
        kind: 'error',
        title: 'Album unavailable',
        message: 'The album couldn’t be loaded. Try refreshing the page.',
      };
    }
  }

  if (path.startsWith('/albums/')) return albumMissing;
  return {
    kind: 'error',
    title: 'Page not found',
    message: 'Head back to the trip library to find your stories.',
  };
}

export default function App() {
  const [page, setPage] = useState<Page>();

  useEffect(() => {
    const controller = new AbortController();
    void resolvePage(
      window.location.pathname.replace(/\/$/, '') || '/',
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        if (result.kind === 'album')
          document.title = `${result.album.title} · Fieldnotes`;
        if (result.kind === 'editor')
          document.title = `${result.trip.title || 'New trip'} · Fieldnotes`;
        setPage(result);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setPage({
          kind: 'error',
          title: 'Journal unavailable',
          message: 'This browser couldn’t open your trip storage.',
        });
      });
    return () => controller.abort();
  }, []);

  if (!page)
    return (
      <>
        <Header />
        <main className="shell loading">
          <output>Opening Fieldnotes…</output>
        </main>
      </>
    );
  if (page.kind === 'credits') return <Credits />;
  if (page.kind === 'library') return <Library trips={page.trips} />;
  if (page.kind === 'editor')
    return <Editor initialTrip={page.trip} isNew={page.isNew} />;
  if (page.kind === 'album')
    return <AlbumView album={page.album} draftId={page.draftId} />;
  return (
    <>
      <Header />
      <main>
        <Notice title={page.title}>
          <p>{page.message}</p>
          <a href="/" className="button button-primary">
            Trip library
          </a>
        </Notice>
      </main>
    </>
  );
}
