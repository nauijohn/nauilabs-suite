import { Header, Icon } from './ui';

const credits = [
  [
    'Lago di Braies at first light',
    'Micah & Sammie Chaffin',
    'https://unsplash.com/photos/a-beautiful-mountain-lake-with-dock-zWTmywY3nyg',
  ],
  [
    'Lago di Braies from above',
    'Finge Holden',
    'https://unsplash.com/photos/a-lake-surrounded-by-mountains-and-trees-NwJ-bJk4VRE',
  ],
  [
    'Boats at Lago di Braies',
    'Samuel Arkwright',
    'https://unsplash.com/photos/a-lake-surrounded-by-mountains-with-a-dock-in-the-middle-vzPL7jFGo_c',
  ],
  [
    'Seceda ridgeline',
    'Otis w',
    'https://unsplash.com/photos/jagged-mountain-peaks-and-green-rolling-hills--9NBSSKg4tQ',
  ],
  [
    'Alfama at dawn',
    'Benjamin Pazdernik',
    'https://unsplash.com/photos/a-sunset-view-of-a-city-with-rooftops-and-palm-trees-tpqsggqhEUg',
  ],
  [
    'A Lisbon tram',
    'Aayush Gupta',
    'https://unsplash.com/photos/yellow-tram-in-historic-lisbon-street-ljhCEaHYWJ8',
  ],
  [
    'The coast near Vík',
    'Job Savelsberg',
    'https://unsplash.com/photos/a-beach-with-waves-crashing-on-it-3AztZicWH_4',
  ],
  [
    'Skógafoss',
    'Tomáš Malík',
    'https://unsplash.com/photos/a-large-waterfall-LaF77hRnE5A',
  ],
];

export function Credits() {
  return (
    <>
      <Header>
        <a href="/" className="button button-secondary">
          <Icon name="back" size={16} /> Trip library
        </a>
      </Header>
      <main className="shell notice">
        <h1>Photo credits</h1>
        <p>
          The sample photographs were resized and encoded as WebP under the{' '}
          <a href="https://unsplash.com/license">Unsplash License</a>.
        </p>
        <ul className="credits">
          {credits.map(([title, author, href]) => (
            <li key={href}>
              <a href={href}>{title}</a> · {author}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
