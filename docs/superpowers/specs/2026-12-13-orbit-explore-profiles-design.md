# Orbit: Field as your planet, Explore, profile orbits, scrolling through time

## Why

The owner is building Orbit as a social platform and asked for four things:

1. The map's timeline should be driven by scrolling, like zooming in and out.
2. The orbit view should be the Field itself, "like your profile".
3. A new Explore page for other people's launches: what is trending, what people may want to see.
4. Another person's profile should show the same orbit view from their side.

They delegated the open choices ("your picks").

## Decisions

- **Scroll is time, not camera.** The wheel over a map multiplies its span (a day to the planet's whole life). The camera keeps its distance; drag still turns. One gesture, one meaning. A slider does the same for keyboards and touch. At either end the wheel goes back to the page.
- **Continuous span, client-side.** A map already loads the planet's newest 50 launches; the span only filters them. No new endpoint. The fixed 7d/30d/1y/Everything buttons and `?zoom=` are gone. Rings are thirds of the span.
- **Field = your planet.** Header, the launch composer, your map, the side panel. No feed, no List/Map toggle. "Your launches" links to your profile's list.
- **Explore** (`/explore`): tabs Trending (default), Latest, People. People is the old Observe search; `/observe` redirects there. The nav tab "Observe" becomes "Explore".
- **Trending** is ranked on the server: `(resonances + 2 × echoes + 1) / (hours + 2)^1.5`, ties to the newer. `GET /launches?sort=trending|latest`; without `sort` the order is unchanged (oldest first).
- **Profiles** open on Orbit (the map, filling the screen); a toggle switches to Launches (the list, `?view=launches`). A launch picked on someone's map opens its page.
- **Seed script** (`apps/backend/scripts/seed-orbit.ts`) for local data.

## Considered and not done

- Keeping camera zoom on pinch or a modifier key: two meanings for near-identical gestures.
- A server endpoint taking an arbitrary span: not needed while a map is capped at 50 launches.
- Sections on one Explore page (trending, people, latest together): more to build; tabs first.

## Not in this change

- The span is not kept in the URL.
- Pinch on a touch screen does not change the span; the slider does.
- Explore shows everyone; orbiting someone does not yet shape it.
- The phone bar's Launch button still only works on the Field.
