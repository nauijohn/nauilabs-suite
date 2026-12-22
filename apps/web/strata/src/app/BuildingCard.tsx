import type { Card } from './wording';

/**
 * What the city records about the building being pointed at. It stays in one
 * place instead of following the pointer, so it reads the same for a mouse, a
 * finger and a moment that picks the building for you. Announced politely to
 * screen readers, for the buildings the moments point at.
 */
export function BuildingCard({ card }: { card: Card | null }) {
  return (
    <aside className="card" aria-live="polite" aria-label="Building details" hidden={card === null}>
      {card && (
        <>
          <p className="card-title">{card.title}</p>
          <p>{card.year}</p>
          <p>{card.height}</p>
        </>
      )}
    </aside>
  );
}
