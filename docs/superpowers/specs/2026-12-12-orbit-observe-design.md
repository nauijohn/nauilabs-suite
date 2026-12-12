# Orbit Observe: find planets and orbit them

Status: approved in conversation ("do it", 2026-12-12). Short design.

## Intent

Let people find each other and follow. The user's words: "being able to
search users, then check their profile, then follow them". Following is
**orbiting**: a satellite orbits a planet (terminology.md).

## Scope

- **In:** search planets; a planet's profile page; Orbit / Leave orbit.
- **Out, for later:**
  - searching launches;
  - narrowing the Field to the planets you orbit (it keeps showing everyone);
  - binaries (mutual orbit) as a named thing;
  - lists of who someone's satellites are.

## Approaches considered

- **Plain text match (chosen):**
  - match the query against handles and display names, case-insensitive;
  - order: exact handle first, then handles that start with it, then names
    that start with it, then names that contain it;
  - no schema change.
- SQLite FTS5: better ranking, but needs an index kept in sync with planets.
  It's worth it when launch search arrives, not for a small community.

## Behaviour (decided)

- **Observe (`/observe`):** replaces "People, coming soon" in the
  navigation.
  - A search box ("Search people…") shows results as you type, and the
    query lives in `?q=`.
  - With an empty box the page shows the newest planets, so it's never
    blank.
  - Each result shows monogram, name, @handle, "Orbits you" when it does,
    and Orbit / Leave orbit. Your own row says "You" and has no button.
- **Profile (`/planets/:handle`):**
  - big monogram, name, @handle, bio, and "N satellites · orbiting M";
  - Orbit / Leave orbit, plus "Orbits you";
  - their recent launches, newest first (top-level only, deleted ones
    hidden);
  - your own profile says "This is you" and has no button;
  - an unknown handle shows "No planet called @x".
- **Links:** names and monograms on launch and echo cards link to profiles.
- **Rules:**
  - You can't orbit yourself.
  - Orbiting twice, or leaving an orbit you weren't in, changes nothing.
  - Counts update straight away everywhere they're cached.
  - Writes need a planet (403 `planet-required`).
- **Query rules:** the query is trimmed, a leading `@` is ignored, and `%`
  and `_` match literally. At most 50 characters. Results are capped at 20;
  the empty query returns the 12 newest planets.

## API

| Route | Auth | Answer |
|---|---|---|
| `GET /planets?q=` | optional | 200 `Planet[]` |
| `GET /planets/handle/:handle` | optional | 200 `Planet`; 404 `planet-not-found` |
| `GET /planets/handle/:handle/launches` | optional | 200 `Launch[]` newest first; 404 |
| `POST /planets/handle/:handle/orbit` | cookie + planet | 200 `Planet` (updated); 404; 409 `cannot-orbit-yourself` |
| `DELETE /planets/handle/:handle/orbit` | cookie + planet | 200 `Planet` (updated); 404 |

`Planet` gains `orbitedByMe` and `orbitsMe`. Both are always false when
signed out, and on your own planet.

## Words

- Observe is new.
- Orbit / Leave orbit, Satellite and Orbiting become **Built** in
  terminology.md.

## Left to the builder

- Layout and styling within the existing glass look.
- Debounce timing.
- Skeletons and empty states beyond the copy above.
