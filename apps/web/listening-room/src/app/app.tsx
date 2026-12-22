import { ChangeEvent, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { readAudioFile } from './metadata';
import { addToQueue, moveQueueItem, removeQueueItem } from './queue';
import { loadMedia, loadState, saveMedia, saveState, storeTrack } from './storage';
import type { Track } from './types';
import './app.css';

const DEMO: Track = {
  id: 'dippermouth-blues',
  title: 'Dippermouth Blues',
  artist: "King Oliver's Creole Jazz Band",
  album: 'The Creole Jazz Band',
  year: '1923',
  duration: 144,
  url: '/demo/dippermouth-blues.mp3',
  artwork: '/demo/louis-armstrong-gottlieb.jpg',
};

type PlayerValue = {
  tracks: Track[];
  queue: string[];
  current?: Track;
  playing: boolean;
  time: number;
  volume: number;
  notice: string;
  playTrack: (track: Track) => void;
  toggle: () => void;
  seek: (time: number) => void;
  skip: (direction: number) => void;
  setVolume: (volume: number) => void;
  enqueue: (ids: string[]) => void;
  remove: (index: number) => void;
  move: (from: number, to: number) => void;
  importFiles: (files: FileList | File[]) => Promise<void>;
};

const PlayerContext = createContext<PlayerValue | null>(null);
const usePlayer = () => {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('Player context missing');
  return value;
};

function PlayerProvider({ children }: { children: React.ReactNode }) {
  const stored = useMemo(() => loadState(), []);
  const [imported, setImported] = useState<Track[]>([]);
  const [queue, setQueue] = useState(stored.queue?.length ? stored.queue : [DEMO.id]);
  const [currentId, setCurrentId] = useState(stored.currentId || DEMO.id);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(stored.volume ?? 0.75);
  const [notice, setNotice] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const playingRef = useRef(playing);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  const tracks = useMemo(() => [DEMO, ...imported], [imported]);
  const current = tracks.find((track) => track.id === currentId);
  const currentUrl = current?.url;

  useEffect(() => {
    if (!stored.tracks?.length) return;
    Promise.all(stored.tracks.map(async (track) => {
      const media = await loadMedia(track.id);
      if (!media) return undefined;
      return {
        ...track,
        url: URL.createObjectURL(media.audio),
        artwork: media.artwork ? URL.createObjectURL(media.artwork) : undefined,
      } as Track;
    })).then((loaded) => setImported(loaded.filter((track): track is Track => Boolean(track))));
  }, [stored.tracks]);

  useEffect(() => {
    saveState({ tracks: imported.map(storeTrack), queue, currentId, volume });
  }, [imported, queue, currentId, volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentUrl) return;
    audio.src = currentUrl;
    audio.load();
    setTime(0);
    if (playingRef.current) audio.play().catch(() => setPlaying(false));
  }, [currentId, currentUrl]);

  const playTrack = (track: Track) => {
    if (currentId === track.id) {
      audioRef.current?.play().then(() => setPlaying(true)).catch(() => setNotice('Select play to begin listening.'));
      return;
    }
    setCurrentId(track.id);
    setPlaying(true);
    setQueue((items) => addToQueue(items, [track.id]));
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().then(() => setPlaying(true)).catch(() => setNotice('Your browser blocked playback. Try play again.'));
    }
  };

  const skip = (direction: number) => {
    const index = queue.indexOf(currentId);
    const nextId = queue[(index + direction + queue.length) % queue.length];
    const next = tracks.find((track) => track.id === nextId);
    if (next) playTrack(next);
  };

  const importFiles = async (files: FileList | File[]) => {
    const additions: Track[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('audio/') && !/\.(mp3|flac|m4a|wav|ogg)$/i.test(file.name)) continue;
      try {
        const metadata = await readAudioFile(file);
        const id = `local-${crypto.randomUUID()}`;
        const artworkUrl = metadata.artwork ? URL.createObjectURL(metadata.artwork) : undefined;
        const track: Track = {
          id,
          title: metadata.title || file.name.replace(/\.[^.]+$/, ''),
          artist: metadata.artist || 'Unknown artist',
          album: metadata.album || 'Imported recordings',
          duration: 0,
          url: URL.createObjectURL(file),
          artwork: artworkUrl,
          imported: true,
        };
        await saveMedia(id, file, metadata.artwork);
        additions.push(track);
      } catch {
        setNotice(`Couldn’t import ${file.name}. Try an MP3, FLAC, M4A, WAV, or OGG file.`);
      }
    }
    if (additions.length) {
      setImported((items) => [...items, ...additions]);
      setNotice(`${additions.length} ${additions.length === 1 ? 'recording' : 'recordings'} added to your library.`);
    } else if (!notice) setNotice('Choose audio files to add to your library.');
  };

  return <PlayerContext.Provider value={{
    tracks, queue, current, playing, time, volume, notice, playTrack, toggle,
    seek: (next) => { if (audioRef.current) { audioRef.current.currentTime = next; setTime(next); } },
    skip, setVolume,
    enqueue: (ids) => setQueue((items) => addToQueue(items, ids)),
    remove: (index) => setQueue((items) => removeQueueItem(items, index)),
    move: (from, to) => setQueue((items) => moveQueueItem(items, from, to)),
    importFiles,
  }}>
    {children}
    <audio ref={audioRef} onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => skip(1)} onLoadedMetadata={(event) => setTime(event.currentTarget.currentTime)}><track kind="captions" /></audio>
  </PlayerContext.Provider>;
}

function Icon({ name, size = 20 }: { name: 'library' | 'queue' | 'plus' | 'play' | 'pause' | 'back' | 'next' | 'volume' | 'arrow' | 'close' | 'up' | 'down' | 'music'; size?: number }) {
  const paths = {
    library: <><path d="M4 4v16M9 4v16M14 5l5 15"/></>,
    queue: <><path d="M4 6h10M4 12h10M4 18h7M17 6v12l5-6z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    play: <path d="m9 6 10 6-10 6z" fill="currentColor" stroke="none"/>,
    pause: <><path d="M9 6v12M15 6v12" strokeWidth="3"/></>,
    back: <><path d="M6 5v14M18 6l-9 6 9 6z" fill="currentColor" stroke="none"/></>,
    next: <><path d="M18 5v14M6 6l9 6-9 6z" fill="currentColor" stroke="none"/></>,
    volume: <><path d="M5 10v4h4l5 4V6l-5 4zM17 9c1 2 1 4 0 6M20 6c3 4 3 8 0 12"/></>,
    arrow: <><path d="m9 5 7 7-7 7"/></>,
    close: <><path d="m7 7 10 10M17 7 7 17"/></>,
    up: <path d="m6 14 6-6 6 6"/>,
    down: <path d="m6 10 6 6 6-6"/>,
    music: <><path d="M9 18V6l10-2v12M9 9l10-2"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Artwork({ track, small = false }: { track: Track; small?: boolean }) {
  return track.artwork ? <img className={small ? 'artwork small' : 'artwork'} src={track.artwork} alt={`${track.album} cover`} /> : <div className={small ? 'artwork small fallback' : 'artwork fallback'} aria-label="No artwork"><Icon name="music" size={small ? 22 : 48}/></div>;
}

function ImportButton() {
  const { importFiles } = usePlayer();
  const input = useRef<HTMLInputElement>(null);
  return <>
    <input ref={input} className="sr-only" type="file" accept="audio/*,.flac,.m4a,.ogg" multiple onChange={(event: ChangeEvent<HTMLInputElement>) => { if (event.target.files) importFiles(event.target.files); event.target.value = ''; }} />
    <button className="import-button" onClick={() => input.current?.click()}><Icon name="plus" size={18}/> Add music</button>
  </>;
}

function Library() {
  const { tracks, playTrack, enqueue } = usePlayer();
  const albums = tracks.reduce<Record<string, Track[]>>((groups, track) => ({ ...groups, [track.album]: [...(groups[track.album] || []), track] }), {});
  return <main className="page library-page">
    <section className="intro">
      <div><h1>Your music,<br/><em>beautifully kept.</em></h1><p>A quiet place for the recordings you love.</p></div>
      <ImportButton />
    </section>
    <div className="section-heading"><h2>Albums</h2><span>{Object.keys(albums).length} in your library</span></div>
    <section className="album-grid" aria-label="Album library">
      {Object.entries(albums).map(([album, albumTracks]) => <article className="album-card" key={album}>
        <Link to={`/album/${albumTracks[0].id}`} className="cover-link"><Artwork track={albumTracks[0]}/><span className="cover-play"><Icon name="play" size={26}/></span></Link>
        <div className="album-card-copy"><Link to={`/album/${albumTracks[0].id}`}><h3>{album}</h3></Link><p>{albumTracks[0].artist}</p><span>{albumTracks[0].year || `${albumTracks.length} ${albumTracks.length === 1 ? 'track' : 'tracks'}`}</span></div>
        <div className="album-actions"><button onClick={() => playTrack(albumTracks[0])}><Icon name="play" size={15}/> Play</button><button aria-label={`Add ${album} to queue`} onClick={() => enqueue(albumTracks.map((track) => track.id))}><Icon name="plus" size={16}/></button></div>
      </article>)}
    </section>
    <section className="listening-note"><span className="note-mark"><Icon name="music" size={26}/></span><div><h2>Made for listening, not managing.</h2><p>Your imported music stays in this browser. No accounts, uploads, or interruptions.</p></div></section>
  </main>;
}

function AlbumDetail() {
  const { id } = useParams();
  const { tracks, current, playTrack, enqueue } = usePlayer();
  const selected = tracks.find((track) => track.id === id);
  const navigate = useNavigate();
  if (!selected) return <main className="page"><h1>Album not found</h1><button onClick={() => navigate('/')}>Back to library</button></main>;
  const albumTracks = tracks.filter((track) => track.album === selected.album);
  return <main className="page detail-page">
    <Link to="/" className="back-link">Library</Link>
    <section className="album-hero"><Artwork track={selected}/><div className="album-hero-copy"><h1>{selected.album}</h1><p className="artist">{selected.artist}</p><p className="album-meta">{selected.year || 'Your collection'} · {albumTracks.length} {albumTracks.length === 1 ? 'recording' : 'recordings'}</p><div className="hero-actions"><button className="primary-button" onClick={() => playTrack(albumTracks[0])}><Icon name="play"/> Play album</button><button className="secondary-button" onClick={() => enqueue(albumTracks.map((track) => track.id))}><Icon name="queue"/> Add to queue</button></div></div></section>
    <section className="track-list" aria-label="Tracks">{albumTracks.map((track, index) => <div className={`track-row ${current?.id === track.id ? 'selected' : ''}`} key={track.id}><button className="track-play" onClick={() => playTrack(track)} aria-label={`Play ${track.title}`}><span>{String(index + 1).padStart(2, '0')}</span><Icon name={current?.id === track.id ? 'pause' : 'play'} size={16}/></button><div><strong>{track.title}</strong><span>{track.artist}</span></div><time>{formatTime(track.duration)}</time><button className="icon-button" aria-label={`Add ${track.title} to queue`} onClick={() => enqueue([track.id])}><Icon name="plus"/></button></div>)}</section>
    <p className="detail-note">An early jazz recording featuring Louis Armstrong on second cornet. Preserved from the original 78 rpm disc.</p>
  </main>;
}

function Queue() {
  const { queue, tracks, current, playTrack, remove, move } = usePlayer();
  return <main className="page queue-page"><div className="queue-heading"><div><h1>Up next</h1><p>Your listening, in your order.</p></div><span>{queue.length} {queue.length === 1 ? 'track' : 'tracks'}</span></div>
    {queue.length ? <section className="queue-list" aria-label="Playback queue">{queue.map((id, index) => {
      const track = tracks.find((item) => item.id === id);
      if (!track) return null;
      return <article className={`queue-row ${current?.id === id ? 'playing' : ''}`} key={id}><button className="queue-track" onClick={() => playTrack(track)}><Artwork track={track} small/><span><strong>{track.title}</strong><small>{track.artist}</small></span></button><div className="queue-controls"><button aria-label={`Move ${track.title} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><Icon name="up"/></button><button aria-label={`Move ${track.title} down`} disabled={index === queue.length - 1} onClick={() => move(index, index + 1)}><Icon name="down"/></button><button aria-label={`Remove ${track.title} from queue`} onClick={() => remove(index)}><Icon name="close"/></button></div></article>;
    })}</section> : <div className="empty-queue"><Icon name="queue" size={36}/><h2>A little silence.</h2><p>Add an album or track to start your queue.</p><Link to="/">Browse your library <Icon name="arrow"/></Link></div>}
  </main>;
}

function Credits() {
  return <main className="page credits-page"><h1>Behind the music</h1><p className="credits-intro">Listening Room’s demo uses public-domain recordings and photography, preserved and shared by cultural archives.</p><section className="credit"><img src="/demo/louis-armstrong-gottlieb.jpg" alt="Louis Armstrong at the Aquarium jazz club, New York, July 1946"/><div><h2>Louis Armstrong, Aquarium, New York</h2><dl><dt>Creator</dt><dd>William P. Gottlieb</dd><dt>Date</dt><dd>July 1946</dd><dt>License</dt><dd>Public domain; dedicated by the photographer, effective February 16, 2010</dd><dt>Source</dt><dd><a href="https://www.loc.gov/item/2023867415/">Library of Congress</a> · <a href="https://commons.wikimedia.org/wiki/File:Louis_Armstrong,_Aquarium,_New_York,_N.Y.,_ca._July_1946_(William_P._Gottlieb_00251).jpg">Wikimedia Commons</a></dd><dt>Modifications</dt><dd>Original 1024 × 775 JPEG bundled without modification; displayed cropped and resized.</dd></dl></div></section><section className="credit"><div className="credit-disc"><Icon name="music" size={42}/></div><div><h2>Dippermouth Blues</h2><dl><dt>Creators</dt><dd>King Oliver’s Creole Jazz Band; Louis Armstrong</dd><dt>Date</dt><dd>1923</dd><dt>License</dt><dd>Public domain in the United States under the Classics Protection and Access Act (published before January 1, 1926)</dd><dt>Source</dt><dd><a href="https://commons.wikimedia.org/wiki/File:Dippermouth_Blues_-_KING_OLIVER%27S_JAZZ_BAND.flac">Wikimedia Commons</a>, sourced from Internet Archive</dd><dt>Modifications</dt><dd>Wikimedia’s 64 kbps MP3 transcode of the original FLAC; no further edits.</dd></dl></div></section></main>;
}

function formatTime(value: number) {
  if (!Number.isFinite(value) || value <= 0) return '—:—';
  return `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`;
}

function PlayerBar() {
  const { current, playing, time, volume, toggle, seek, skip, setVolume } = usePlayer();
  return <footer className="player-bar"><div className="now-playing">{current && <><Artwork track={current} small/><div><strong>{current.title}</strong><span>{current.artist}</span></div></>}</div><div className="transport"><div className="transport-buttons"><button aria-label="Previous track" onClick={() => skip(-1)}><Icon name="back"/></button><button className="main-play" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}><Icon name={playing ? 'pause' : 'play'} size={22}/></button><button aria-label="Next track" onClick={() => skip(1)}><Icon name="next"/></button></div><div className="timeline"><span>{formatTime(time)}</span><input aria-label="Seek" type="range" min="0" max={current?.duration || 100} step="0.1" value={Math.min(time, current?.duration || 100)} onChange={(event) => seek(Number(event.target.value))} style={{ '--progress': `${(time / (current?.duration || 100)) * 100}%` } as React.CSSProperties}/><span>{formatTime(current?.duration || 0)}</span></div></div><div className="volume"><Icon name="volume" size={19}/><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => setVolume(Number(event.target.value))} style={{ '--progress': `${volume * 100}%` } as React.CSSProperties}/></div></footer>;
}

function Shell() {
  const { notice } = usePlayer();
  return <div className="app-shell"><header className="topbar"><Link to="/" className="brand" aria-label="Listening Room home"><span className="brand-mark"><i/><i/><i/></span><span>Listening Room</span></Link><nav aria-label="Main navigation"><NavLink to="/" end><Icon name="library"/><span>Library</span></NavLink><NavLink to="/queue"><Icon name="queue"/><span>Queue</span></NavLink><NavLink to="/credits"><span>Credits</span></NavLink></nav><div className="desktop-import"><ImportButton/></div></header><div className="route-content"><Routes><Route path="/" element={<Library/>}/><Route path="/album/:id" element={<AlbumDetail/>}/><Route path="/queue" element={<Queue/>}/><Route path="/credits" element={<Credits/>}/></Routes></div>{notice && <output className="toast">{notice}</output>}<PlayerBar/></div>;
}

export default function App() {
  return <PlayerProvider><Shell/></PlayerProvider>;
}
