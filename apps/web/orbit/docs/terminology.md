# Orbit terminology

Orbit by NauiLabs names its things after space: things launched into a
gravitational field, and the waves they send back. Use these words in everything people see: labels,
buttons, counts, empty states, notifications, emails.

**Where the words apply in code: everywhere.** One vocabulary runs from the
database to the screen, so nothing needs translating between layers:

| Layer          | Example                                                                       |
| -------------- | ----------------------------------------------------------------------------- |
| Database       | tables `planets`, `launches`, `resonances`, `orbits`; `launches.planet_id`, `drifted_from_id`; `orbits.satellite_id` → `planet_id` |
| API            | `GET /launches?window=`, `POST /launches/:id/resonance`, `GET /planets/me`, problem types `planet-not-found`, `launch-not-found` |
| Contracts      | `Launch` (`planetId`, `planet`, `resonances`, `resonatedByMe`), `NewLaunch`, `Planet`, `NewPlanet` |
| Backend        | `modules/orbit/launches`, `modules/orbit/planets`, the `Launches` and `Planets` services |
| Web app        | `LaunchCard`, `launches.service.ts`, `planets.service.ts`, `createLaunch()`, `getMyPlanet()` |

One table holds every kind of launch: an **echo** is a launch with a
`parent_id`, a **ripple** is an echo of an echo (same `root_id`), and a
**drift** is a launch with `drifted_from_id`. When a new term is added
(say Beam), it gets the same treatment in every layer.

Echoes have their own routes: `GET /launches/:id/echoes` (the thread, oldest
first) and `POST /launches/:id/echoes`. On the web, `getEchoes()`,
`createEcho()`, `EchoThread` and `EchoComposer`; the Field opens a thread with
`?launch=<id>`, and each launch has its own page at `/launches/:id`. An echo
comes back as a `Launch` with `parentId` set; every `Launch` carries `echoes`,
its count, and `topEchoes`, its two most-resonated echoes (ties to the
oldest), shown under it in the Field with an inline "Add an echo…" box
(`EchoPreview`, `EchoComposer variant="inline"`).
`echoers` and `echoerCount` name who joined in (up to 3, the latest first),
shown as faces by a launch's counts (`Facepile`). On screen, Resonate is a
waves icon and Echo a speech-bubble icon, each with its count; screen
readers hear "Resonate, 4 so far" and "Echo, 3 so far".

The Field (`/`, `FieldPage`) is your own planet, drawn as a **map**
(`FieldMapView`, with `FieldMap3D` or the flat `FieldMap`): your satellites
circle it (`GET /planets/handle/:handle/satellites`, `getSatellites()`, at
most 24, the latest to join first) and your own launches sit further out the
older they are, past three age rings. You launch from here. A satellite's
card says "Orbits you" and "Open planet", a launch's says "Open
conversation". A profile shows the same map for that planet.

`author` is not an Orbit term: code says "the planet that launched it"
(`planetId`), and screens show that planet's name and @handle.

## Content

| Generic              | Orbit term    | Verb / action           | In use                                   | Status  |
| -------------------- | ------------- | ----------------------- | ---------------------------------------- | ------- |
| Home (your planet)   | **Field**     |                         | "Field", "Your orbit"                    | Built   |
| Post                 | **Launch**    | Launch                  | "Imani launched", "her latest launch"    | Built   |
| Like                 | **Resonate**  | Resonate                | "31 resonances"                          | Built   |
| Comment              | **Echo**      | Echo                    | "Echo back…", "12 echoes"                | Built   |
| Reply (to a comment) | **Ripple**    | Ripple                  | "an echo with 4 ripples"                 | Planned |
| Branch (side topic)  | **Drift**     | Drift                   | "Priya drifted this conversation"        | Planned |
| Share / repost       | **Amplify**   | Amplify                 | "Amplified by June"                      | Planned |

A launch goes out, an echo comes back from it, a ripple answers the echo:
each layer is smaller than the one before. A drift is a conversation that moves
somewhere else and gets its own space (this replaced Tangent's "tangent").

## People

| Generic                  | Orbit term       | In use                                | Status   |
| ------------------------ | ---------------- | ------------------------------------- | -------- |
| A user / their profile   | **Planet**       | "You're a planet", "Set up your planet" | Built    |
| Follower (follows you)   | **Satellite**    | "Imani has 120 satellites"            | Built    |
| Following (you follow)   | **Orbiting**     | "12 satellites · orbiting 30"         | Built    |
| Mutual follow            | **Binary**       | "You and Dov are a binary"            | Proposed |
| Follow / unfollow        | **Orbit** / **Leave orbit** | button labels; "Orbits you" | Built    |
| Discover launches and people | **Explore**  | "Explore", "Trending", "Search people…" | Built  |

The model is one-way following (no friend requests); mutual follows are
named, not approved.

Explore (`/explore`, `ExplorePage`) is where everyone's launches are. It has
three tabs: **Trending** (`GET /launches?window=30d&sort=trending`: what
people are responding to now, fading with age), **Latest** (`sort=latest`,
newest first) and **People** (`?tab=people`, `ObservePage`), which searches
planets by handle and name (`GET /planets?q=`; the newest planets when the
box is empty). "Observe" was the old name for the people search; `/observe`
redirects to the People tab.

Explore is laid out as a home feed: the composer on top, the tabs, then the
launches. In the feed each launch (`LaunchCard variant="feed"`) carries its
resonance in a column down its left edge, with its rank above it on Trending.
A launch nobody has echoed shows only an "Echo" link; one with echoes shows
them and the echo box. On wide screens a side rail has **People to orbit**
(`PeopleToOrbit`: the newest planets you don't orbit yet) and Active
discussions.

A profile (`/planets/:handle`, `PlanetProfile`)
shows the counts, "Orbits you", Orbit / Leave orbit, and then either the
planet's **Orbit** (its map, `PlanetOrbit`) or its **Launches** as a list
(`?view=launches`, `PlanetLaunches`). In code and the database:
`orbits (satellite_id, planet_id)`, `orbitPlanet()` / `leaveOrbit()`, and
`Planet.orbitedByMe` / `orbitsMe`. Orbiting doesn't change Explore yet: it
shows everyone.

A planet (`planets` table in the Orbit database) has a handle (`@imani`,
3–20 letters, numbers or underscores, stored lowercase), a display name and
an optional bio. You pick them at sign-up; an account without one is sent to
`/setup` before it reaches the Field. A satellite orbiting a planet is a row
in `orbits`.

## Moving through time

Launches are kept forever, but a map shows one span of time, so nothing
turns into an endless scroll. It opens on the last **7 days**. Scrolling
over the map changes the span, from the last day to **Everything** (the
planet's whole life); the slider under the map ("How far back") does the same
for a keyboard or a finger. The rings relabel as it moves. Once the span can
go no further, the wheel scrolls the page again. The maths is in
`features/field/lib/span.ts`. The span is not kept in the URL.

Explore's feeds look back a fixed 30 days. The API's windows are
`GET /launches?window=7d|30d|365d|all`.

## The picture

Orbit exists to get away from endless scrolling. Explore has a feed, but
the idea is a picture you look at: you are a planet, the people who
follow you circle it as satellites, and each launch leaves your planet and
drifts outward as days pass. The sign-in and sign-up pages show it in
the Field's own 3D scene with sample data (`AuthScene3D`; the flat
`OrbitScene` is its fallback), and the Field shows it live, built from your
real data. The sky behind the signed-in app carries a far galaxy (`Galaxy`).

## Messages

| Generic        | Orbit term | In use                                  | Status   |
| -------------- | ---------- | --------------------------------------- | -------- |
| Direct message | **Beam**   | "Beam Imani", "3 new beams", inbox "Beams" | Proposed |

A launch goes out to the whole Field; a beam is aimed at one person.

## Not used

- **Tangent**, **Derivatives**, **Derive**, **Integrate**: the old Tangent vocabulary.
- **Orbit** for a post or a feed: it's the product name. As a verb it means follow.
- **Signal**: the first pick for a post, replaced by Launch.
- Celestial-body names for content (planet, moon, comet): charming, but "reply to this moon" doesn't survive daily use.
