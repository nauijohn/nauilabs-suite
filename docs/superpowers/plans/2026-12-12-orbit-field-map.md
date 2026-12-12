# Orbit Field Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Map" view to the Field: your planet in the centre, your real satellites circling it, your own launches placed by age, all of it hoverable and clickable, pausing when pointed at.

**Architecture:** One new public backend endpoint lists a planet's satellites. On the web, pure placement maths lives in `features/field/lib/map.ts`; an SVG scene (`FieldMap.tsx`) built with the technique of the sign-in `OrbitScene` renders it; `FieldPage` switches between list and map from `?view=map`.

**Tech Stack:** Effect 4 HttpApi + SQLite (backend, `bun test`), React 19, TanStack Query/Router, Tailwind 4, shadcn components from `@nauilabs/ui`, Vitest (`*.spec.ts(x)`).

**Spec:** `docs/superpowers/specs/2026-12-12-orbit-field-map-design.md`

## Global Constraints

- Work only in `.worktrees/feat-orbit-map` on `feat/orbit-map`; PR into `dev`, assignee `nauijohn`. Never merge.
- Run tasks through Nx: `bun nx test @nauilabs/backend`, `bun nx test @nauilabs/orbit`, `bun nx typecheck <project>`.
- Styling: shadcn components first, Tailwind classes only. New keyframes go only in `apps/web/orbit/src/styles.css`. Data-driven positions go in SVG attributes (`transform`, `r`, `cx`), never in `style`. Class strings are written out whole so Tailwind sees them.
- Words: planet, satellite, launch, orbit, echo, resonance. Never "follower", "post", "author", "user" in new code names or copy.
- Backend layout: contracts in `packages/contracts`, handlers one per file, routes hold groups only, tests in `__tests__/`.
- No new runtime dependency.
- Cap constants: 24 satellites (`MAP_SATELLITES`), 50 launches (existing `PROFILE_LAUNCHES`).
- Commit after each task; end commit messages with `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.

## Review Focus

1. A launch whose `createdAt` is slightly in the future (clock skew): it sits at the inner edge, never inside the planet or at `NaN`. Test in Task 3.
2. "Everything" zoom on a planet created minutes ago: the window is never zero, so no division by zero and rings still render. Test in Task 3.
3. A satellite with `bio: null` and a very long display name, and a launch with a 2,000-character unbroken string: the cards stay inside the viewport, truncate, and show no "null". Test in Task 5.
4. Zero satellites and zero launches at once: the scene still renders the planet and rings with both empty lines, no crash. Test in Task 6.
5. Touch: tapping a satellite opens its card instead of navigating away immediately, and the card's link navigates. Test in Task 5.

---

### Task 1: Satellites endpoint

**Files:**
- Modify: `apps/backend/src/modules/orbit/planets/services/planets.ts`
- Create: `apps/backend/src/modules/orbit/planets/handlers/satellites.ts`
- Modify: `apps/backend/src/modules/orbit/planets/handlers/index.ts`, `apps/backend/src/modules/orbit/planets/routes.ts`
- Test: `apps/backend/src/modules/orbit/planets/__tests__/satellites.test.ts`

**Interfaces:**
- Produces: `GET /planets/handle/:handle/satellites` → `200 Array<Planet>` | `404 planet-not-found`, in `PlanetsGroup` (endpoint name `"satellites"`). `export const MAP_SATELLITES = 24` and `Planets.satellites(planetId: string, viewer: Option.Option<string>): Effect.Effect<ReadonlyArray<Planet>>` in `services/planets.ts`.

- [ ] **Step 1: Write the failing tests** in `satellites.test.ts`, using the helpers and style of `planets/__tests__/observe.test.ts` (`makeTestApp`, `signup`, `createPlanet`, `app.client()`):
  - `"an unknown handle is 404 planet-not-found"`.
  - `"a planet nobody orbits has no satellites"` → `200`, `[]`.
  - `"lists satellites, the latest to join orbit first"`: planets `ana` then `ben` orbit `imani` → handles `["ben", "ana"]`.
  - `"does not list planets the planet itself orbits"`: `imani` orbits `cy`; `cy` is absent from imani's satellites.
  - `"fills orbitedByMe and orbitsMe for a signed-in viewer"`: `imani` orbits `ana` back; fetched as imani, `ana` has `orbitedByMe: true, orbitsMe: true`, `ben` has `orbitedByMe: false, orbitsMe: true`; fetched signed out, both flags are `false`.
  - `"returns at most 24"`: 26 planets orbit → length `24`, and the planet's own `satellites` count is `26`.
- [ ] **Step 2: Run** `bun nx test @nauilabs/backend` — the new file fails with 404s on the route.
- [ ] **Step 3: Implement.** `Planets.satellites` reuses the existing `select(viewer, where, tail)` helper, joining or filtering on `orbits` (`planet_id = planetId`), ordered by `orbits.created_at DESC, orbits.satellite_id`, `LIMIT MAP_SATELLITES`. If `select` cannot order by a column of `orbits`, extend it rather than writing a second planet query. The handler mirrors `handlers/launches.ts` (find by handle, `PlanetNotFound`, then the service). Register it in the group with `error: PlanetNotFound` and in `PlanetsHandlersLive`.
- [ ] **Step 4: Run** `bun nx test @nauilabs/backend` and `bun nx typecheck @nauilabs/backend` — all pass.
- [ ] **Step 5: Commit** `feat(orbit): list a planet's satellites`.

### Task 2: Web service for satellites

**Files:**
- Modify: `apps/web/orbit/src/services/planets.service.ts`
- Test: `apps/web/orbit/src/services/__tests__/planets.service.spec.ts`

**Interfaces:**
- Produces: `planetKeys.satellites(handle: string)` → `[...planetKeys.all, 'satellites', handle.toLowerCase()]`; `getSatellites(handle: string)` → `queryOptions` resolving `ReadonlyArray<Planet>`.

- [ ] **Step 1: Add failing tests** in the existing spec's style: `getSatellites('Imani')` requests `/planets/handle/Imani/satellites`, decodes an array of planets, uses key `['orbit-planets', 'satellites', 'imani']`, and rejects on a body that is not an array of planets.
- [ ] **Step 2: Run** `bun nx test @nauilabs/orbit` — fails, `getSatellites` not exported.
- [ ] **Step 3: Implement** with `handlePath`, `decodePlanets` and `retry: retryUnlessMissing`.
- [ ] **Step 4: Run** the tests — pass.
- [ ] **Step 5: Commit** `feat(orbit): fetch a planet's satellites on the web`.

### Task 3: Placement maths

**Files:**
- Create: `apps/web/orbit/src/features/field/lib/map.ts`
- Test: `apps/web/orbit/src/features/field/lib/__tests__/map.spec.ts`

**Interfaces:**
- Consumes: `FieldWindow`, `Launch` from `#services/launches.service`; `Planet` from `#services/planets.service`.
- Produces (all exported from `map.ts`):

```ts
/** View units; the scene's viewBox is -200 -200 400 400, centred on the planet. */
export const MAP = { planet: 24, inner: 40, outer: 172 } as const
export const DAY_MS = 86_400_000
export interface Ring { readonly r: number; readonly label: string }
export interface PlacedLaunch { readonly launch: Launch; readonly r: number; readonly angle: number }
export interface PlacedSatellite { readonly planet: Planet; readonly orbit: 0 | 1 | 2; readonly start: number }

/** 7d/30d/365d in ms; 'all' is the time since the planet was created, never less than one day. */
export function windowMs(window: FieldWindow, planetCreatedAt: string, now: number): number
/** OWNER WRITES THE BODY. Age → distance from the centre, within [MAP.inner, MAP.outer]. */
export function launchRadius(ageMs: number, windowMs: number): number
/** Three rings; each r is launchRadius(mark, windowMs). */
export function ringsFor(window: FieldWindow, windowMs: number): ReadonlyArray<Ring>
/** "12 days", "1 month", "2 years": used for the 'all' ring labels. */
export function ageLabel(ms: number): string
/** 0–359, the same for the same id every time. */
export function launchAngle(id: string): number
/** Launches no older than the window, newest first, each with its radius and angle. */
export function placeLaunches(launches: ReadonlyArray<Launch>, windowMs: number, now: number): ReadonlyArray<PlacedLaunch>
/** Satellites dealt round-robin onto orbits 0,1,2 in the order given, evenly spaced within each orbit. */
export function placeSatellites(planets: ReadonlyArray<Planet>): ReadonlyArray<PlacedSatellite>
```

Ring marks: `7d` → 1, 3, 7 days labelled `1 day`, `3 days`, `7 days`; `30d` → 7, 14, 30 days labelled `7 days`, `14 days`, `30 days`; `365d` → 30, 182, 365 days labelled `1 month`, `6 months`, `1 year`; `all` → 1/3, 2/3 and all of `windowMs`, labelled with `ageLabel`.

- [ ] **Step 1: Write the failing tests:**
  - `windowMs`: `'7d'` → `7 * DAY_MS`; `'all'` with a planet created 400 days before `now` → `400 * DAY_MS`; `'all'` with a planet created 5 minutes ago → `DAY_MS` (Review Focus 2); `'all'` with an unparsable date → `DAY_MS`.
  - `launchRadius` contract only (the owner chooses the curve, so no exact mid values): `launchRadius(0, w) === MAP.inner`; `launchRadius(w, w) === MAP.outer`; for ages `0, w/10, w/2, w` the results never decrease; `launchRadius(-5000, w) === MAP.inner` (Review Focus 1); `launchRadius(2 * w, w) === MAP.outer`; result is finite for `w = DAY_MS`.
  - `ringsFor`: labels exactly as listed above for `7d`, `30d`, `365d`; for `all` with `windowMs = 90 * DAY_MS` labels `1 month`, `2 months`, `3 months`; the last ring's `r` is `MAP.outer`; radii never decrease.
  - `ageLabel`: `DAY_MS` → `1 day`; `12 * DAY_MS` → `12 days`; `45 * DAY_MS` → `1 month`; `800 * DAY_MS` → `2 years`.
  - `launchAngle`: same id → same value; integer in `[0, 360)`; 20 different ids give more than 10 different angles.
  - `placeLaunches`: drops a launch older than the window; keeps newest-first order; a launch dated 1 minute in the future is kept with `r === MAP.inner`.
  - `placeSatellites`: 0 → `[]`; 7 planets → orbits `[0,1,2,0,1,2,0]`; the three on orbit 0 have starts 120° apart; 24 → 8 per orbit.
- [ ] **Step 2: Run** `bun nx test @nauilabs/orbit` — fails, module missing.
- [ ] **Step 3: Implement everything except the body of `launchRadius`.** Leave it as the signature, its doc comment, a `TODO(you)` describing the contract and the linear-versus-curve trade-off from the spec, and `throw new Error('launchRadius: not written yet')`.
- [ ] **Step 4: Run** the tests — everything passes except the `launchRadius`, `ringsFor` and `placeLaunches` cases that depend on it.
- [ ] **Step 5: Owner checkpoint.** Stop and ask the owner to write the body of `launchRadius` (5–10 lines), pointing at the file and the contract tests. If they decline, write the linear version: clamp `ageMs / windowMs` to `[0, 1]` and interpolate between `MAP.inner` and `MAP.outer`.
- [ ] **Step 6: Run** the tests and `bun nx typecheck @nauilabs/orbit` — all pass.
- [ ] **Step 7: Commit** `feat(orbit): place satellites and launches on the Field map`.

### Task 4: The scene

**Files:**
- Create: `apps/web/orbit/src/features/field/components/FieldMap.tsx`
- Modify: `apps/web/orbit/src/styles.css` (keyframes only)
- Test: `apps/web/orbit/src/features/field/components/__tests__/FieldMap.spec.tsx`

**Interfaces:**
- Consumes: everything Task 3 produces; `planetLabel` from `#lib/author`.
- Produces:

```ts
export function FieldMap(props: {
  planet: Planet                              // the centre
  satellites: ReadonlyArray<Planet>
  launches: ReadonlyArray<Launch>             // already this planet's own
  window: FieldWindow
  now?: number                                // defaults to Date.now(); for tests
  onOpenLaunch: (id: string) => void
  className?: string
}): JSX.Element
```

This task renders and animates; Task 5 adds the cards. Each satellite is an SVG `<a>` to `/planets/$handle` (TanStack `Link` if it renders inside SVG, otherwise a plain `<a href>` built with the router) with `data-satellite={handle}`; each launch is a `<g role="link" tabIndex={0} data-launch={id}>` that calls `onOpenLaunch` on click, Enter and Space.

- [ ] **Step 1: Write the failing tests** (render inside the providers the other field component specs use):
  - renders one `[data-satellite]` per satellite and one `[data-launch]` per launch inside the window; a launch older than the window is absent.
  - ring labels for `window="7d"` are `1 day`, `3 days`, `7 days`.
  - a satellite's accessible name is `Ana, @ana, satellite`; a launch's starts with `Launched` and contains the start of its text.
  - launches appear in DOM order newest first.
  - clicking a launch, and pressing Enter on it, calls `onOpenLaunch` with its id.
  - a button named `Pause` toggles to `Play` and sets `data-paused="true"` on the scene root; toggling back removes it.
  - with no satellites and no launches the planet and three rings still render.
- [ ] **Step 2: Run** `bun nx test @nauilabs/orbit` — fails, component missing.
- [ ] **Step 3: Implement the scene.** Follow `features/auth/components/OrbitScene.tsx` for the centred `viewBox`, the squashed tilted orbits (radii 52, 96, 146 for orbits 0, 1, 2; durations 22s, 38s, 64s), and counter-rotation so each satellite's initial stays upright. Satellites are tinted with the existing `--planet-*` tones via `planetLabel(...).tone`, classes written out whole in a lookup. The scene root is a `group` whose `hover` and `data-[paused=true]` states set `[animation-play-state:paused]` on every animated descendant; `focus-within` does the same. All motion classes are `motion-safe:`.
- [ ] **Step 4: Add the fly-in.** In `styles.css`, add `--animate-fly-out` with a keyframe that goes from `transform: scale(0); opacity: 0` to `transform: scale(1); opacity: 1` (about 900ms, ease-out, `both`), and `--animate-shimmer` for the trail's slow opacity pulse. Each launch is `<g transform="rotate(angle)"><g class="motion-safe:animate-fly-out"><g transform="translate(r 0)">…dot and trail…</g></g></g>`, so the scale carries it from the centre to its radius with no per-item CSS. Stagger with four fixed delay classes chosen by index.
- [ ] **Step 5: Run** the tests and typecheck — pass.
- [ ] **Step 6: Commit** `feat(orbit): draw the Field map`.

### Task 5: Cards for satellites and launches

**Files:**
- Create: `apps/web/orbit/src/features/field/components/SatelliteCard.tsx`, `apps/web/orbit/src/features/field/components/LaunchPeek.tsx`
- Modify: `apps/web/orbit/src/features/field/components/FieldMap.tsx`
- Test: `apps/web/orbit/src/features/field/components/__tests__/FieldMap.spec.tsx` (extend)

**Interfaces:**
- Produces: `SatelliteCard({ planet }: { planet: Planet })` — monogram, display name, @handle, bio when present, "N satellites · orbiting M", "Orbits you" when `orbitsMe`, and a link "Open planet". `LaunchPeek({ launch, now, onOpen })` — the first 180 characters of the text, `relativeTime`, resonance and echo counts, and a button "Open conversation".

- [ ] **Step 1: Find the trigger that works on SVG.** Try `@nauilabs/ui/components/hover-card` with the SVG element as trigger; confirm in the running app (`bun nx dev @nauilabs/orbit`) that the card opens on hover and on keyboard focus and is positioned beside the element while the scene is paused. If it does not anchor to SVG, use `popover`, then `tooltip`. Record which one in the component's doc comment.
- [ ] **Step 2: Write the failing tests:**
  - focusing a satellite shows a card with its display name, handle and counts, and a link named `Open planet` to `/planets/ana`.
  - a satellite with `bio: null` shows no bio line and no text `null`; a 120-character display name is rendered with a truncating class (Review Focus 3).
  - focusing a launch shows the first 180 characters followed by `…` for a 2,000-character unbroken text, and the card has a wrapping/breaking class (Review Focus 3).
  - a pointer event of type `touch` on a satellite opens the card and does not navigate; activating `Open planet` navigates (Review Focus 5).
  - `Open conversation` calls `onOpenLaunch` with the id.
- [ ] **Step 3: Implement** both cards with existing shadcn pieces and `Monogram`, and wire them into `FieldMap`. On touch, the first tap opens the card (prevent the link's default); mouse click and Enter still open the target directly.
- [ ] **Step 4: Run** tests and typecheck — pass.
- [ ] **Step 5: Commit** `feat(orbit): satellite and launch cards on the Field map`.

### Task 6: The Field's Map view

**Files:**
- Modify: `apps/web/orbit/src/routes/_authenticated/index.tsx`, `apps/web/orbit/src/features/field/components/FieldPage.tsx`, `apps/web/orbit/src/features/field/components/FieldPanel.tsx`, `apps/web/orbit/src/features/field/lib/messages.ts` (or `zoom.ts`) for copy, `apps/web/orbit/docs/terminology.md`, `apps/web/orbit/docs/architecture.md`
- Test: `apps/web/orbit/src/features/field/components/__tests__/FieldPage.spec.tsx` (create), `apps/web/orbit/src/features/field/lib/__tests__/zoom.spec.ts` (extend if copy lands there)

**Interfaces:**
- Consumes: `FieldMap`, `getSatellites`, `getPlanetLaunches`, `MAP_SATELLITES` is backend-only, so the web uses `planet.satellites > satellites.length` to decide whether to show the cap line.
- Produces: route search gains `view?: 'map'`; `FieldPage` gains `view: 'list' | 'map'`, `onView: (view: 'list' | 'map') => void`, `onOpenLaunch: (id: string) => void`; `FieldPanel` gains `onOpenLaunch?: (id: string) => void`.

Exact copy:
- Toggle: `aria-label="View"`, items `List` and `Map`.
- No satellites: `No satellites yet. When someone orbits you, they'll circle here.`
- No launches in the window: `You haven't launched anything in {span}.` with the existing `Zoom out` button when a wider window exists; at `all`: `You haven't launched anything yet.`
- Satellite cap: `{shown} of {total} satellites`.
- Launch cap, shown when exactly 50 launches came back: `Your 50 newest launches`.
- Load failure: title `The map didn’t load`, the existing `Try again` button retrying both queries.

- [ ] **Step 1: Write the failing tests** for `FieldPage` with mocked services:
  - `view="list"` renders the feed and no scene; `view="map"` renders the scene and no `role="feed"`.
  - choosing `Map` calls `onView('map')`; the composer and the side panel are present in both views.
  - map view requests the signed-in planet's satellites and launches by its handle.
  - zero satellites and zero launches: both empty lines show, the planet renders, nothing throws (Review Focus 4).
  - 24 satellites returned with `planet.satellites === 130` shows `24 of 130 satellites`; 50 launches shows `Your 50 newest launches`; 49 does not.
  - when either query fails, `The map didn’t load` shows and `Try again` refetches.
  - in map view an "Active discussions" link calls `onOpenLaunch(id)`; in list view it keeps its `#launch-<id>` href.
  - route: `validateSearch({ view: 'map' })` keeps `view: 'map'`; any other value drops it.
- [ ] **Step 2: Run** `bun nx test @nauilabs/orbit` — fails.
- [ ] **Step 3: Implement.** The route validates `view`, passes `onView` (writes `view: undefined` for list, `replace: true`) and `onOpenLaunch` (sets `?launch=`). `FieldPage` keeps its header, composer and aside; only the feed region swaps for a `FieldMapView` section that runs the two queries and renders the states above around `FieldMap`. The scene is square and fits the column (`aspect-square w-full max-h-full`).
- [ ] **Step 4: Update docs.** In `terminology.md` add the Map view under the Field's row or notes (`?view=map`, `FieldMap`, `GET /planets/handle/:handle/satellites`, `getSatellites()`); in `architecture.md` add `lib/map.ts` and `FieldMap` to the field feature.
- [ ] **Step 5: Verify in the browser.** Run the backend and `bun nx dev @nauilabs/orbit`, sign in with a planet that has satellites and launches, and check: the toggle and URL, hover pauses the scene, cards open for both kinds, clicking a launch opens the panel, a new launch flies out, each zoom relabels the rings, reduced motion shows a still scene, a narrow viewport still fits. Fix what fails.
- [ ] **Step 6: Run** `bun nx run-many -t test typecheck -p @nauilabs/backend @nauilabs/orbit contracts` — all pass; note the counts.
- [ ] **Step 7: Commit** `feat(orbit): Map view on the Field`.
- [ ] **Step 8: Open the PR.** `git push -u origin feat/orbit-map`, then `gh pr create --base dev --assignee nauijohn` with the test and typecheck results in the body, any failure stated plainly, ending with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
