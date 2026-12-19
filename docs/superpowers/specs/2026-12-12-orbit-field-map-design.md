# Orbit: the Field as a map

Date: 2026-12-12. Status: awaiting the owner's approval.

## Intent

Orbit exists to get away from conventional scrolling. The Field today is a
list. This adds a second way to look at it: a picture of your own planet,
with the people who orbit you circling it and your launches travelling away
from it as they age. The owner's words: "I want the posts, friends to be
visual". You point at something, the motion stops, and you see what it is.

## What the owner specified

- The view is a planet (the signed-in user) in the centre.
- The planets that orbit the user (their satellites) circle it.
- The user's launches appear as rockets or particles leaving the planet,
  further out the older they are ("moving away, based on days").
- Pointing the cursor at the picture stops the animation.
- Hovering a satellite shows details about that planet.
- Launches can be hovered or clicked.

Everything below this section that is not in that list is the designer's
call, made because the owner said "you determine".

## Goals

- Real data: real satellites, real launches, placed by real age.
- Everything on the map can be pointed at, focused with the keyboard, or
  tapped, and says what it is.
- No new runtime dependency.

## Non-goals (this version)

- Launches from the planets you orbit. The map shows only your own launches;
  the list stays the place for "what's around me".
- The map on another planet's profile page. The endpoint and the component
  take a handle so this is easy later, but only the Field uses them now.
- A full, paged list of satellites.
- Orbiting or leaving orbit from the hover card.
- Dragging, panning, or pinch zoom. Zoom stays the existing four-step toggle.

## Anti-goals

- A decoration. If the dots can't be told apart or opened, it has failed.
- Motion that can't be stopped, or that makes a target hard to hit.
- A scene so crowded it is unreadable.

## Constraints

- Styling rule: shadcn components first, Tailwind classes only, CSS only in
  the two global theme files (keyframes go in `apps/web/orbit/src/styles.css`
  next to the existing `orbit` and `launch` ones). Data-driven positions go in
  SVG attributes (`transform`, `r`), not in `style`.
- Orbit terminology in every layer: planet, satellite, launch. Never "follower",
  "post" or "author" in code or copy.
- Backend layout: per-resource `contracts/`, `handlers/`, `services/`, routes
  hold groups only, tests in `__tests__/` per folder.
- Git: work in `.worktrees/feat-orbit-map` on `feat/orbit-map`, PR into `dev`.

## Approaches considered

1. **SVG with CSS animation, extending `OrbitScene`** (chosen). Each
   satellite and launch is a real element. Hover, focus and click come from
   the browser; pausing is one `animation-play-state` rule; nothing new to
   install; it already obeys the styling rule. Cost: it slows down and becomes
   unreadable past a few hundred elements, so satellites are capped.
2. **Canvas 2D.** Scales to thousands of items, but hover detection against
   moving targets, hover cards, keyboard and screen-reader support would all
   be hand-built.
3. **3D with three.js.** The most striking look, at the price of a large
   dependency and the same hand-built interaction as canvas.

The spec is about pointing at things and reading details, which is exactly
what approach 1 gets for free. The owner handed over this choice.

## Design

### Where it lives

A "List / Map" toggle in the Field header, beside the zoom toggle. The choice
is kept in the URL as `?view=map` (absent means list), the same way `?zoom=`
and `?launch=` are kept. The map replaces only the feed area: the header, the
launch composer and the side panel stay. Keeping the composer means a new
launch appears leaving the planet as soon as it is sent. The side panel's
"Active discussions" links point at feed cards that are not on screen in map
view, so in map view only they open the conversation panel (`?launch=<id>`)
instead. List view is unchanged.

### Data

- **Satellites: new endpoint.** `GET /planets/handle/:handle/satellites`, in
  the public `PlanetsGroup` (optional sign-in, like the profile routes).
  Returns `Array<Planet>`: the planets orbiting that handle, most recently
  joined orbit first, capped at 24 (a named constant beside
  `PROFILE_LAUNCHES`). 404 `planet-not-found` for an unknown handle. Backed
  by a new `Planets.satellites(planetId, viewer)` service method. The planet's
  existing `satellites` count gives the total, so the map can say
  "24 of 130 satellites".
- **Launches: existing endpoint.** `GET /planets/handle/:handle/launches`
  already returns the planet's 50 newest top-level launches. The web filters
  them to the zoom window. Creating or deleting a launch must refresh this
  query as well as the Field's (it already does).
  The cap of 50 is accepted for this version and stated, not hidden: when 50
  come back, the map shows "Your 50 newest launches" under the scene. A
  windowed launches endpoint is a later change.
- Web: `getSatellites(handle)` in `planets.service.ts` with a
  `planetKeys.satellites(handle)` key; orbit and leave-orbit elsewhere do not
  change your own satellites, so no extra invalidation.

### The scene

A square SVG centred on the planet, built from the technique in
`features/auth/components/OrbitScene.tsx` (centred `viewBox`, rotation
classes, counter-rotation so labels stay upright). It lives in
`features/field/components/FieldMap.tsx`, with placement maths as pure
functions in `features/field/lib/map.ts`.

- **Planet:** centre, showing the user's initial. `OrbitScene` on the sign-in
  page is left as it is.
- **Satellites:** up to 24, spread over three tilted orbits, each a dot with
  the planet's initial. Speeds reuse the three existing durations.
- **Age rings:** three dashed rings whose labels follow the zoom:
  7 days → 1 day, 3 days, 7 days; 30 days → 7, 14, 30 days;
  1 year → 1 month, 6 months, 1 year; Everything → thirds of the time since
  the planet was created.
- **Launches:** one particle with a short trail per launch. Its distance from
  the planet comes from its age within the zoom window; its direction is
  derived from its id, so it stays in the same place between visits. Real
  travel is far too slow to see (a week to cross the 7-day view), so the
  visible motion is: each launch flies out from the planet to its place when
  the map opens or the launch is created, then rests there with a slow
  shimmer on its trail.

### Pointing at things

- Moving the cursor anywhere onto the picture pauses the whole scene, as the
  owner asked ("point the cursor to that visual then the animation will
  stop"), so a moving satellite never has to be chased. Keyboard focus on any
  satellite or launch pauses it too. Leaving resumes from the same position.
- A visible Pause / Play button does the same for touch and keyboard users.
- With reduced motion set, nothing moves and nothing flies in.
- **Satellite card:** display name, @handle, bio, satellite and orbiting
  counts. Clicking the satellite opens `/planets/$handle`.
- **Launch card:** the start of the text, how long ago, resonance and echo
  counts. Clicking opens the existing conversation panel (`?launch=<id>`).
- Cards use the shared `hover-card` (or `popover`) component. On touch, a tap
  opens the card and the card holds the link to open the planet or launch.
- Every satellite and launch is a focusable link with an accessible name
  ("Ana, @ana, satellite"; "Launched 3 days ago: …"). Launches are in the tab
  order newest first.

### States

- Loading: the planet and rings, no dots, `aria-busy`.
- Failed: the Field's existing error alert with "Try again".
- No satellites: the scene still shows, with a line "No satellites yet".
- No launches in the window: a line saying so, with the existing "Zoom out"
  button when a wider window exists.
- More satellites than the cap: "24 of 130 satellites" under the scene.

### Tests

- Backend: the satellites endpoint (order, cap, unknown handle,
  `orbitedByMe` / `orbitsMe` filled for a signed-in viewer).
- Web: unit tests for `lib/map.ts` (ring labels per zoom, radius from age,
  stable direction from id, satellite spread).
- `bun nx test` and typecheck for the backend, contracts and Orbit web
  projects, results stated in the PR.

## Left to the builder

- Exact sizes, colours and timing, within the existing theme.
- How satellites are divided between the three orbits.
- The flying-in animation's implementation. One way that needs no per-item
  CSS: scale a group from 0 to 1 around the centre while its child is
  translated to the launch's radius by an SVG attribute.
- Whether `hover-card` works with an SVG trigger. Check this first; if it
  does not, use `popover` or `tooltip`, whichever anchors to an SVG element.

## Left to the owner

This repo is worked in learning mode, so one decision is kept for the owner
to write: `launchRadius(ageMs, windowMs)` in `lib/map.ts`, the rule that
turns a launch's age into its distance. Linear spacing is honest but crowds
today's launches against the planet; a curve spreads recent launches out and
squeezes old ones. The ring positions must come from the same function.

How it is handed over: the builder writes everything around it, with the
function as a signature and a TODO, and tests that pin only its contract
(age 0 sits at the inner edge, age equal to the window sits on the outer
ring, older is never closer, the result is clamped to that range). The
builder then stops and asks the owner to write the body. If the owner would
rather not, the builder writes the linear version. The PR is not opened with
the TODO still in place.

Outcome: the owner left the choice to the builder. The builder chose the
square-root curve over linear, because in the browser the linear version
bunched three weeks of launches against the planet on the "Everything" zoom.
