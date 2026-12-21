export type Photo = {
  id: string;
  src: string;
  alt: string;
  note: string;
};

export type Album = {
  title: string;
  place: string;
  date: string;
  story: string;
  photos: Photo[];
};

export type Trip = Album & {
  id: string;
  updatedAt: number;
};

export const MAX_PHOTOS = 30;
export const MAX_IMAGE_LENGTH = 700_000;
export const MAX_UPLOAD_BYTES = 30_000_000;
export const limits = {
  title: 90,
  place: 90,
  story: 2400,
  alt: 160,
  note: 600,
};

export const sampleImages = {
  'braies-dock': 'Morning light on the boathouse dock at Lago di Braies',
  braies: 'An aerial view of turquoise water beneath the Dolomites',
  'braies-shore': 'Small wooden boats and bright water framed by pines',
  seceda: 'A narrow trail crosses the grassy cliffs at Seceda',
  'lisbon-roofs': 'The rooftops of Alfama in the first light of morning',
  'lisbon-tram': 'A yellow tram moving along a street in Lisbon',
  vik: 'White Atlantic surf breaks on the dark beach near Vík',
  skogafoss: 'Skógafoss cuts through a green canyon',
};

function samplePhoto(id: keyof typeof sampleImages, note: string): Photo {
  return { id, src: `/photos/${id}.webp`, alt: sampleImages[id], note };
}

export const sampleTrips: Trip[] = [
  {
    id: 'dolomites',
    title: 'Days in the Dolomites',
    place: 'South Tyrol, Italy',
    date: '2025-09-14',
    story:
      'Early mornings, long trails, and the quiet between the peaks.\n\nWe drove into South Tyrol with a loose plan and spent the better part of a week following the light.',
    updatedAt: Date.UTC(2025, 8, 14),
    photos: [
      samplePhoto(
        'braies-dock',
        'Lago di Braies, just after dawn. The whole lake was still enough to hold the mountains.',
      ),
      samplePhoto(
        'seceda',
        'The ridge at Seceda. We stopped here for a late lunch with our feet hanging over the grass.',
      ),
      samplePhoto(
        'braies',
        'From above, the water was a different shade of blue in every little inlet.',
      ),
      samplePhoto(
        'braies-shore',
        'Back by the boats before leaving for the valley.',
      ),
    ],
  },
  {
    id: 'lisbon',
    title: 'Late light in Lisbon',
    place: 'Lisbon, Portugal',
    date: '2025-06-06',
    story:
      'A few days of walking through Alfama, following the sound of trams and getting to know the city one steep street at a time.',
    updatedAt: Date.UTC(2025, 5, 6),
    photos: [
      samplePhoto(
        'lisbon-roofs',
        'First light over the rooftops, from the terrace at Portas do Sol.',
      ),
      samplePhoto(
        'lisbon-tram',
        'We let this one go by and took the long way home on foot.',
      ),
    ],
  },
  {
    id: 'iceland',
    title: 'Where the land ends',
    place: 'South Coast, Iceland',
    date: '2025-02-21',
    story:
      'Along the south coast in winter, the weather moved faster than we did. Every bend in the road felt like the start of a different landscape.',
    updatedAt: Date.UTC(2025, 1, 21),
    photos: [
      samplePhoto(
        'vik',
        'A line of white water off Dyrhólaey, with nothing but Atlantic beyond it.',
      ),
      samplePhoto(
        'skogafoss',
        'Skógafoss from above. The spray made the air feel like rain.',
      ),
    ],
  },
];

export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

export function newTrip(): Trip {
  return {
    id: newId(),
    title: '',
    place: '',
    date: '',
    story: '',
    photos: [],
    updatedAt: Date.now(),
  };
}

export function albumFrom({ title, place, date, story, photos }: Trip): Album {
  return {
    title: title.trim() || 'Untitled trip',
    place: place.trim(),
    date,
    story: story.trim(),
    photos,
  };
}

export function isTripDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
}

export function displayDate(date: string) {
  if (!isTripDate(date)) return '';
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

export function photoCount(count: number) {
  return `${count} ${count === 1 ? 'photo' : 'photos'}`;
}

export function movePhoto(photos: Photo[], source: string, target: string) {
  const from = photos.findIndex(({ id }) => id === source);
  const to = photos.findIndex(({ id }) => id === target);
  if (from < 0 || to < 0 || from === to) return photos;
  const next = [...photos];
  const [photo] = next.splice(from, 1);
  next.splice(to, 0, photo);
  return next;
}

export function tripPath(id: string, preview = false) {
  return `/trips/${encodeURIComponent(id)}${preview ? '/preview' : ''}`;
}
