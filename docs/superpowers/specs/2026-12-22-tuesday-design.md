# Tuesday: design

Approved by the owner on 2026-12-22. "Tuesday" is a working name.

## Intent

Tuesday is a made-up moving company with one landing page. Its hero is a truck the visitor packs, and packing it produces a price: "See your move before you book it."

It is a portfolio piece for freelance clients. Forge, Nacre and Vesper already show cinematic product pages; this one shows a service business page that wins customers by answering "what will this cost me?" first.

**Goals:** usable within seconds with no instructions; a price that visibly follows the load; a page that still makes sense to someone who never drags anything.

**Non-goals:** backend, accounts, payments, saved loads, address lookup, real rates, multi-truck moves.

**Anti-goals:** dark luxury styling, gradients, glass, stock photos, invented reviews, awards or customer counts, or anything that could pass for a real booking.

## Approaches considered

- **A. Flat cutaway from the side (chosen).** Easy to read and drag, tiny files, works on phones. The furniture kit has no side views, so they are generated from its models.
- **B. Isometric sprites.** Ready-made, but depth makes dragging fiddly.
- **C. Live 3D.** Heavier, and too close to Orbit and Strata.

## The page

1. **Header:** wordmark, sound switch (off by default), "Book" link to the booking section.
2. **Hero:** headline "See your move before you book it.", one sentence, the truck, the item tray, presets (Studio, 1 bed, 3 bed), Clear, and the quote. It opens with the Studio load packed, so the first view shows the idea and a price.
3. **Quote:** truck, crew, hours, distance, stairs and total. On small screens a slim total bar stays at the bottom until the booking section is reached.
4. **Moving day:** arrive and wrap, load, drive, unload, done. Times come from the current load.
5. **The worries:** three answers, on damage, delays and extra charges.
6. **Booking:** date, name and email, with the load and price summarised. Confirming shows a locally made reference and says nothing was sent.
7. **Footer:** demo statement and asset credits.

## Rules

One cell is about 20 cm. The cargo space is 12 cells high; x runs from the cab to the doors and y runs up from the floor. The view is one layer deep, a deliberate simplification.

| Truck | Length | Crew | Fee |
|---|---|---|---|
| Small | 28 | 2 | $90 |
| Medium | 42 | 3 | $140 |
| Large | 64 | 4 | $210 |

- A dropped item falls straight down in its column until it lands.
- It must stay inside the truck, and at least half its width must be supported.
- Nothing may rest on a TV, lamp or plant.
- An added item takes the lowest free spot, then the one nearest the cab.
- If it doesn't fit, the next truck up is used and the page says why. If the large truck is full, the item is refused with an explanation.
- The truck is always the smallest that contains the load, so it can shrink again.
- Removing an item lets everything above it fall straight down in its own column. The support rule is not re-checked then, so nothing jumps sideways.

**Price in whole dollars:** `hours × crew × 44 + truck fee + miles × 3`

- `work = sum of item minutes × (1 + 0.1 × flights of stairs)`
- `raw minutes = 30 + work ÷ crew + miles × 2`
- `hours = raw minutes rounded up to the next half hour, at least 2`
- Miles: 5, 10, 25 or 50, starting at 10. Flights of stairs: 0 to 4, starting at 0.
- An empty truck has no price; it invites the visitor to add something.

**Moving day** starts at 8:00. Arrive and wrap takes 30 minutes, loading 55% of `work ÷ crew`, the drive `miles × 2`, unloading the rest. "Done by" is 8:00 plus the quoted hours.

These rules were prototyped. At 10 miles with no stairs: Studio is a small truck, 4 hours, $472; 1 bed is medium, 4.5 hours, $764; 3 bed is large, 5 hours, $1,120.

## Look

Bold and practical, like the side of a well-kept truck: flat colour, thick shapes, big lettering.

- **Type:** Bowlby One for headlines and the truck's lettering, Public Sans for everything else.
- **Colour:** warm paper background, near-black ink, one strong truck colour, one accent for actions. The builder picks the values; text must meet WCAG AA.
- **Furniture:** the generated vectors, recoloured so neighbouring wooden pieces can be told apart.
- **Truck:** an original vector drawn to match, because it must be cut open and come in three lengths. This replaces the Car Kit named in the proposal, whose trucks are closed and fixed in size.
- **Motion:** a short drop and settle when an item lands, the truck growing when it changes size, nothing else ambient. With reduced motion, changes are instant.

## Access and quality

- Everything works without dragging: tap to add, select, move with arrow keys or on-screen buttons, remove.
- Changes to load, truck and price are announced politely to screen readers.
- Usable from 320 px wide; touch dragging must not trap page scrolling.
- Furniture art at most 15 KB gzipped; the page's JavaScript at most 150 KB gzipped.

## Assets

| Asset | Source | Licence |
|---|---|---|
| Furniture | Kenney Furniture Pack 1.0, https://opengameart.org/content/furniture-kit | CC0 |
| Sounds | https://opengameart.org/content/100-cc0-metal-and-wood-sfx | CC0 |
| Bowlby One | `@fontsource/bowlby-one` | OFL |
| Public Sans | `@fontsource-variable/public-sans` | OFL |

Everything is hosted in the app, nothing is hotlinked, and CREDITS.md lists it all. kenney.nl refuses automated downloads; use the OpenGameArt links.

## Left to the builder

Exact colours, truck drawing, spacing, supporting copy, icons and settle timing, within the rules above.
