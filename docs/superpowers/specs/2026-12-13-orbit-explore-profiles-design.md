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

## After review

An independent read found three defects, all fixed with tests: the wheel stopped working on a map after a failed load and a retry; the slider's far end was not "Everything" for about 8% of planet ages (a float falling a hair short); and re-running the seed script could fail on, or delete, real rows that hung off seed rows. The seed script now only adds unless `--reset` is given.

Also changed: a pinch (ctrl + wheel) and a sideways swipe are left to the browser; the 3D rings are redrawn only when their labels change; a profile's back link goes to the people search.

Left as they are:

- Slider steps are fine-grained and the thumb announces a number, not "Last 7 days" (the shared slider does not pass `aria-valuetext` through). The label beside it does say it.
- On a short screen the profile's map can be squeezed, and the wheel must reach the end of the span before the page scrolls.
- Without WebGL, a launch dot on a profile's flat map opened in a new tab lands on the profile, not the launch.
- Explore's feed has no limit (nor had the Field's before it) and its list items carry no position-in-set.
- The seed script is outside the backend's typecheck.

