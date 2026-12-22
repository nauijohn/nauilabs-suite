export type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  url: string;
  artwork?: string;
  imported?: boolean;
  year?: string;
};

export type StoredTrack = Omit<Track, 'url' | 'artwork'> & {
  imported: true;
  hasArtwork: boolean;
};

export type StoredLibrary = {
  tracks: StoredTrack[];
  queue: string[];
  currentId?: string;
  volume: number;
};
