import type { StoredLibrary, Track } from './types';

const DB_NAME = 'listening-room';
const STORE_NAME = 'media';
const STATE_KEY = 'listening-room-state';
const memoryMedia = new Map<string, { audio: Blob; artwork?: Blob }>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMedia(id: string, audio: Blob, artwork?: Blob) {
  if (!globalThis.indexedDB) {
    memoryMedia.set(id, { audio, artwork });
    return;
  }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put({ audio, artwork }, id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

export async function loadMedia(id: string): Promise<{ audio: Blob; artwork?: Blob } | undefined> {
  if (!globalThis.indexedDB) return memoryMedia.get(id);
  const db = await openDatabase();
  const media = await new Promise<{ audio: Blob; artwork?: Blob } | undefined>((resolve, reject) => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return media;
}

export function loadState(): Partial<StoredLibrary> {
  try {
    return JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveState(state: StoredLibrary) {
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function storeTrack(track: Track): StoredLibrary['tracks'][number] {
  const { url: _url, artwork: _artwork, ...stored } = track;
  return { ...stored, imported: true, hasArtwork: Boolean(track.artwork) };
}
