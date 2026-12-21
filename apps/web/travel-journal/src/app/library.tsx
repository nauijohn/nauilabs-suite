import {
  albumFrom,
  displayDate,
  photoCount,
  tripPath,
  type Trip,
} from './journal';
import { Brand, Header, Icon } from './ui';

function TripCard({ trip }: { trip: Trip }) {
  const { title, place, date, photos } = albumFrom(trip);
  const [cover] = photos;
  return (
    <article className="trip-card">
      <a
        href={tripPath(trip.id)}
        className="card-cover"
        aria-label={`Edit ${title}`}
      >
        {cover ? (
          <img src={cover.src} alt={cover.alt} loading="lazy" />
        ) : (
          <Icon name="photo" size={34} />
        )}
      </a>
      <div className="card-caption">
        <div>
          <p className="card-place">
            {[place, displayDate(date)].filter(Boolean).join(' · ') ||
              'Draft trip'}
          </p>
          <h3>
            <a href={tripPath(trip.id)}>{title}</a>
          </h3>
          <p className="card-count">{photoCount(photos.length)}</p>
        </div>
        {cover && (
          <a
            className="icon-button card-open"
            href={tripPath(trip.id, true)}
            aria-label={`View ${title} album`}
          >
            <Icon name="diagonal" size={17} />
          </a>
        )}
      </div>
    </article>
  );
}

export function Library({ trips }: { trips: Trip[] }) {
  const featured = trips.find((trip) => trip.photos.length > 0);
  const cover = featured?.photos[0];
  return (
    <>
      <Header>
        <a className="button button-primary" href="/trips/new">
          <Icon name="plus" size={17} /> New trip
        </a>
      </Header>
      <main className="shell library">
        <div className="library-intro">
          <div>
            <p className="eyebrow">Personal archive</p>
            <h1>Travel journal</h1>
            <p className="subheading">
              Places I’ve been, in photographs and notes.
            </p>
          </div>
          <a className="library-index" href="#all-trips">
            Browse trips <Icon name="down" size={14} />
          </a>
        </div>
        {featured && cover && (
          <section className="feature" aria-labelledby="feature-title">
            <img
              className="feature-image"
              src={cover.src}
              alt={cover.alt}
              fetchPriority="high"
            />
            <div className="feature-content">
              <p className="feature-place eyebrow">
                <Icon name="pin" size={16} />
                {featured.place || 'Featured trip'}
              </p>
              <h2 id="feature-title">{albumFrom(featured).title}</h2>
              <p className="feature-deck">{featured.story.split('\n\n')[0]}</p>
              <div className="feature-actions">
                <a
                  className="button button-light"
                  href={tripPath(featured.id, true)}
                >
                  View album <Icon name="arrow" size={16} />
                </a>
                <a className="button button-glass" href={tripPath(featured.id)}>
                  <Icon name="edit" size={16} /> Edit trip
                </a>
              </div>
            </div>
            <div className="feature-meta">
              {featured.date && (
                <span>
                  <Icon name="calendar" size={15} />{' '}
                  {displayDate(featured.date)}
                </span>
              )}
              <span>
                <Icon name="photo" size={16} />{' '}
                {photoCount(featured.photos.length)}
              </span>
            </div>
          </section>
        )}
        <section
          className="trip-index"
          id="all-trips"
          aria-labelledby="trip-index-title"
        >
          <div className="section-heading">
            <h2 id="trip-index-title">All trips</h2>
            <span>
              {trips.length} {trips.length === 1 ? 'trip' : 'trips'}
            </span>
          </div>
          {trips.length ? (
            <div className="trip-grid">
              {trips.map((trip) => (
                <TripCard key={trip.id} trip={trip} />
              ))}
            </div>
          ) : (
            <p className="subheading">Create a trip to start your journal.</p>
          )}
        </section>
        <footer className="library-footer">
          <Brand />
          <a href="/photo-credits">
            Photo credits <Icon name="diagonal" size={14} />
          </a>
        </footer>
      </main>
    </>
  );
}
