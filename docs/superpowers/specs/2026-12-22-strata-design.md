# Strata: Manhattan through time

Date: 2026-12-22. Direction approved by the owner in conversation ("yes, please
use opensourced assets from the internet"). This document awaits their approval.

Lines marked **(my call)** were decided by the author, not the owner. The owner
can overturn any of them.

## Intent

A new portfolio app. The owner asked for an eye-catching concept and chose
"Strata: a city through time. Drag a slider and a 3D city grows building by
building, using open data." It should prove two things: handling real
geospatial data, and rendering performance.

The audience is assumed to be prospective clients **(my call; the owner was
asked and did not say)**. Success is that a visitor drags the slider within
seconds, understands what they are seeing, and believes it.

## What the owner decided

- The concept above.
- The city is Manhattan.
- The design as sketched in conversation: a pale 3D massing model coloured by
  era, a timeline slider with play, jump-to moments, building details, honest
  wording, smoothed years, a flat fallback, no backend, three.js.
- Assets are open-source material from the internet, not made up.

## Goals

1. Manhattan as a 3D model you can turn, tilt and zoom.
2. A timeline from 1719 to today. Dragging it, or pressing play, makes
   buildings rise in the year they were built.
3. Point at or tap a building to see its name (where recorded), year and height.
4. A few jump-to moments that move the camera and the year together.
5. The page says plainly what the data is and is not.
6. Smooth on a desktop and usable on a phone.
7. Without WebGL, a flat map with the same slider.

## Non-goals

- Demolished buildings disappearing. New York publishes them from 1996 on; it
  is the obvious next version.
- Other boroughs, or a second city.
- Real roof shapes, setbacks or spires. Each building is its outline pushed up
  to its roof height, so the Empire State Building is a tall block.
- Street names, map tiles, search, accounts, a backend.

## Anti-goals

- Implying this is what Manhattan looked like in a given year. It shows only
  buildings that still stand.
- A slider that stutters or lags behind the hand.
- A blank or broken page on a phone or without WebGL.
- Looking like the other apps in this repo. Orbit, Zenith, Nacre and Forge are
  dark; Pantry and Fieldnotes are warm paper with a serif; Beacon is navy on
  paper.
- Any request to another site while the app runs.

## The data

Measured on 2026-12-22 from NYC Open Data, "BUILDING" (Building Footprints),
published by the NYC Office of Technology and Innovation, dataset `5zhs-2jue`.

| Measure | Manhattan |
| --- | --- |
| Buildings | 45,169 |
| No construction year | 828 (1.8%) |
| No roof height | 75 |
| Year range | 1719 to 2026 |
| Built before 1900 | 9,813 |
| With a name | 907 |
| Outline points | 604,116 (13.4 per building) |
| Triangles when extruded | about 1.72 million |
| Raw download (GeoJSON) | 36 MB |
| Packed at 0.1 m precision | 1.83 MB, 1.45 MB gzipped |

- **Access.** `https://data.cityofnewyork.us/resource/5zhs-2jue.geojson`, no
  account. Manhattan is `bin >= 1000000 and bin < 2000000`. One request for
  everything timed out; pages of 5,000 ordered by `bin, objectid` took about
  6 seconds each.
- **Fields.** `the_geom`, `bin`, `name`, `construction_year`, `height_roof`
  (feet above ground), `feature_code`, `last_status_type`.
- **Years are rough.** The city's own notes say years before 2002 mostly come
  from tax records and are approximate. 53% of Manhattan's years are multiples
  of 5, and three years (1900, 1910, 1920) hold 35% of all buildings.
- **Survivors only.** The dataset lists buildings standing today.
- **Other features.** 44,600 are ordinary buildings (code 2100). The rest are
  garages (398), skybridges (36), buildings under construction (35), and about
  100 parking structures, canopies, placeholders and the like.
- **Licence.** The catalogue lists no licence. The dataset's notes point to the
  NYC Open Data terms of use. The city's open data law is reported to make
  public data sets available without restrictions on use, while allowing the
  city to require that the source, version and any changes are named. I did not
  read the official text.

Field notes: https://github.com/CityOfNewYork/nyc-geo-metadata/blob/main/Metadata/Metadata_BuildingFootprints.md

## Approaches

**City.** Manhattan (chosen by the owner). Amsterdam has complete years back
before 1600 but is almost flat in 3D and has 872 placeholder years. Paris lacks
an exact year for 37% of buildings, Chicago for 46%. Nothing usable was found
for Manila.

**Renderer.**

- **three.js through `@react-three/fiber`, one merged mesh (chosen, my call).**
  Orbit already uses both, with a WebGL check, a lazy chunk and draw-on-demand.
  The whole island is one mesh and one draw call. Each building's year is
  stored on its vertices and the slider is one number sent to the shader, so
  dragging costs no work per building.
- deck.gl: built for exactly this kind of data, but a large new dependency, and
  its extruded layer rebuilds or filters on the CPU unless customised.
- MapLibre with vector tiles: gives streets and labels for free, but needs a
  tile pipeline and hosting, and the look would be a generic web map.

**Data delivery.**

- **Packed once, shipped as a static file (chosen, my call).** No backend, no
  network dependency at build or run time, and 1.5 MB to download.
- Calling the city's API from the browser: 36 MB, slow, and breaks when the API
  does.
- Serving it from the repo's backend: adds a service to a page that needs none.

## Design

### What you see

One full-window scene with a thin layer of controls over it.

```
┌──────────────────────────────────────────────────────────────┐
│ STRATA  Manhattan                                 About data │
│ Buildings standing today, by the year they were built        │
│                                                              │
│                    ░░▒▒▓▓ the island, 3D ▓▓▒▒░░              │
│                                                              │
│  1931                                     ┌────────────────┐ │
│  38,104 of 45,169 buildings               │ Empire State   │ │
│                                           │ 1931 · 381 m   │ │
│  ▶  ▁▁▁▂▂▃▅▇█████▆▃▂▂▂▂▁▂▂▁               └────────────────┘ │
│     ───────────────●──────────────  1719 ─ 2026              │
│  [1811 The grid] [1902 Flatiron] [1931 Empire State] [Today] │
└──────────────────────────────────────────────────────────────┘
```

- **The model.** The island on a cool chalk-grey ground, water a shade darker,
  parks marked. Buildings are matte blocks under soft daylight.
- **Colour.** Each building is coloured by the era it was built in, in banded
  mineral tones from deep oxide red for the oldest through ochre and sandstone
  to slate and pale steel for the newest. The same colours fill the chart and
  the legend.
- **The year.** A large year and a count: how many of today's buildings had
  been built by then.
- **The chart.** Buildings per decade, drawn above the slider and coloured by
  era. Decades, because single years would mostly show the rounding.
- **Type.** A condensed grotesque for labels and tabular figures for numbers,
  in the manner of a survey plate. **(my call)** The exact families and colour
  values are the builder's, within "light, cool, mineral" and unlike the
  existing apps.

### The timeline

- A real slider, one step per year, 1719 to the current data year.
- Keyboard: arrows move a year, Page Up and Page Down a decade, Home and End
  the ends.
- Play runs to the present at an even pace, about a minute for the whole range,
  and stops there. Dragging the slider stops play.
- On arrival the city grows by itself once, from 1800 to today in about 20
  seconds, then rests on today. Any input stops it. With reduced motion it does
  not run and the page opens on today. **(my call)**
- A building rises from the ground over about one year of slider travel rather
  than popping in.

### Years, honestly

- **Smoothing.** A building whose recorded year is before 2002 and a multiple
  of 5 is given an animation year spread across the ten years around it, fixed
  by its building number so it never changes between visits. Everything else
  uses its recorded year. **(my call on the exact rule)**
- **Named buildings are not smoothed.** The 907 buildings with a name rise in
  their recorded year, so a landmark never appears years early. **(my call)**
- **The dataset wins.** There is no table of corrections. Where the city's year
  differs from the known date (it records the Flatiron Building as 1903; it was
  completed in 1902), the model follows the city and the caption says so.
  **(my call)**
- **Counts and details use recorded years only.** The smoothed year is never
  shown as a fact.
- **Approximate.** Years before 2002 are marked "approx." in the details card.
- **No year (828).** Shown only when the slider is at the present, in a neutral
  grey, and labelled "year not recorded". **(my call)**
- **No height (75).** Drawn one storey tall and labelled "height not recorded".
  **(my call)**
- **What is drawn.** Buildings, garages and skybridges. Buildings under
  construction, placeholders and the other minor types are left out.
  **(my call)**

### Wording on the page

- Under the title, always visible: "Buildings standing today, by the year they
  were built."
- "About the data" opens a short panel: where the data comes from and when it
  was fetched, that demolished buildings are missing, that older years are
  approximate and the animation spreads them out, that blocks are outlines
  pushed up to roof height, and the credits.

### Jump-to moments

Four to six buttons. Each sets a year and flies the camera to a place, with one
sentence of caption and one archival image.

- Proposed: 1811, the street grid is laid out; 1903, the Flatiron Building;
  1931, the Empire State Building; 1973, the World Trade Center, which is not
  in the model because only surviving buildings are; today.
- A moment about a building uses the year the dataset records for it, so the
  building is standing when the camera arrives. The caption gives the
  historical date where the two differ.
- At least one moment must show a gap in the data, as 1973 does.
- Every date and caption is checked against a source before it ships.
- A moment about a building also opens that building's details card.

### Building details

- Desktop: pointing at a building highlights it and shows a card. Phone: tap.
- The card: name if recorded, recorded year (with "approx." where it applies),
  height in metres and feet.
- Without a pointer: the slider, play, the moments (with their cards) and
  "About the data" all work from the keyboard. Picking an arbitrary building
  does not, and there is no browsable list of buildings in this version.
  `DESIGN.md` records that as a known gap. **(my call)**

### Camera and phones

- Drag to turn, right-drag or two fingers to move, wheel or pinch to zoom. The
  camera cannot go below the ground or lose the island.
- On a phone the controls sit in a bottom bar, and the moments scroll sideways.
- The scene draws only when something changes, as Orbit's does.

### Without WebGL

If WebGL is missing, or the scene fails or loses its context, a flat map takes
over: the same outlines seen from above, same colours, same slider and play,
same wording. It is drawn from the same packed file.

- It can be zoomed and moved, because at full-island size a building is
  smaller than a pixel.
- Moments set the year and centre the view.
- Building details are not required in the flat map. The builder may add them
  if the picking code makes it cheap. **(my call)**
- It is a safety net, not a second product: it must stay responsive while the
  slider moves, and need not animate buildings rising.

### Open assets

Everything that is not written for this app comes from an open source, is
stored in the repo, and is credited in `apps/web/strata/ATTRIBUTION.md` in the
format Nacre uses. Nothing is hotlinked.

| Asset | Source | Licence |
| --- | --- | --- |
| Buildings | NYC Open Data, Building Footprints (`5zhs-2jue`) | NYC Open Data terms; credit source, date and changes |
| Land outline | NYC Open Data, Borough Boundaries (`gthc-hcne`) | same |
| Parks | NYC Open Data, Parks Properties (`enfh-gkve`, 396 in Manhattan) | same |
| Fonts | `@fontsource` packages | OFL 1.1 |
| Icons | `lucide-react`, already in the repo | ISC |
| Archival images for the moments **(my call)** | Library of Congress, NYPL Digital Collections or Wikimedia Commons | public domain or CC0 only |
| Renderer | `three`, `@react-three/fiber` | MIT |

A credit line stays on screen: "Building data: NYC Open Data."

## How it is built (my calls)

- **Where.** `apps/web/strata`, package `@nauilabs/strata`, a single page with
  no router, shaped like Beacon's app. Dev port 4206, preview 4306 (4200 to
  4205 and 4210 are taken). `PRODUCT.md` and `DESIGN.md` as the other apps have.
- **Dependencies.** `three` and `@react-three/fiber` at Orbit's versions,
  camera controls from three's own add-ons, no `@react-three/drei`.
- **Packing script.** A Bun script in the app fetches the three datasets in
  pages, drops what is not drawn, converts to metres, and writes the packed
  file plus a small summary (counts per decade, fetch date). The output is
  committed under `apps/web/strata/public/`, so builds and CI need no network.
  The script is rerun by hand to refresh the data.
- **Loading.** The 3D code is a lazy chunk fetched after the WebGL check, as in
  Orbit. A worker unpacks the file and builds the mesh, so the page stays
  responsive. The title, wording and slider are usable before the model
  arrives.
- **Mesh.** One geometry. Each vertex carries its building's animation year and
  era. The vertex shader scales height by how far the slider is past that year.
- **Picking.** Must answer within a frame or two without scanning 45,169
  buildings on the main thread.
- **Merging.** The owner's local `dev` has an unpushed commit that touches
  `bun.lock`, `package.json` and `tsconfig.json`. Expect small conflicts there.

## Performance

- Measured: 1.72 million triangles, 1.45 MB gzipped.
- Not measured: frame rate. Targets are 60 frames a second on a laptop and at
  least 30 on a mid-range phone while dragging the slider.
- The first thing built is the bare mesh with the slider, before any interface
  work. The builder measures it on a laptop and in Chrome's phone emulation
  with the processor slowed, which is an indication and not a phone.
- The owner is then asked to open the dev server on their own phone over the
  local network and say how it feels. This does not block the rest of the
  work. No hosting is set up for it.
- If a phone misses the target: lower the pixel ratio, then simplify outlines
  when packing (a tolerance of about 1 m), in that order.
- If it still misses, that device gets the flat map, with a "Try 3D" switch.
  A separate lighter phone mesh is not built in this version. **(my call)**

## Testing

- Unit tests for everything that is not drawing: the packed format (written
  then read back), year smoothing (stable, within range, recorded year
  untouched), era and decade grouping, the count for a year, the card's wording
  for approximate and missing values.
- Component tests for the slider's keyboard behaviour, reduced motion, and the
  switch to the flat map when the 3D scene fails, with the 3D chunk mocked as
  Orbit's tests do.
- A check that the committed data matches its summary.
- Lint, test, build and typecheck through Nx, with results stated in the PR.
- The 3D scene itself is checked by eye in a browser, on desktop and phone
  sizes.

## Left to the builder

- Exact colours, fonts, spacing and motion curves, within the direction above.
- The packed file's layout, and whether outlines are simplified.
- How picking works.
- The final list of moments, their camera positions, captions and images.
- Whether the chosen year is kept in the address bar so a link can open on it.
