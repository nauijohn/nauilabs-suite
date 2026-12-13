# Orbit: 3D scene on sign-in, and a galaxy in the sky

Date: 2026-12-13. Approved by the owner in conversation ("yes that's fine").
Builds on `2026-12-13-orbit-field-map-3d-design.md`.

## Intent

The owner wants the sign-in and sign-up pages to show the same 3D planets as
the Field, not the flat drawing, and the planet-with-orbits in the bottom
right of the signed-in sky replaced by a galaxy: 3D if possible, but static.

## Goals

1. Sign-in and sign-up show the Field's lit 3D scene: a planet, satellites
   circling it, launches travelling away past the age rings.
2. The sky behind every signed-in page has a galaxy low in the right corner
   where the planet and its orbits were. It looks 3D (tilt, depth) and never
   moves.

## Non-goals

- Dragging or pointing at the sign-in scene. The pitch and the form sit over it.
- A galaxy that turns, or that differs per page.
- The "YOU" label on the sign-in planet: the 3D planet has none.

## Anti-goals

- A sign-in form that waits for three.js. The form must be usable first.
- A second live WebGL canvas behind the Field's map.

## Approaches

**Sign-in scene**

- **Reuse `map3d/Scene.tsx` with sample data (chosen).** One scene to keep,
  and the sign-in page shows exactly what the app shows.
- A separate, simpler three.js scene: a second thing to keep in step.
- Keep the SVG and shade it better: cannot look lit.

**Galaxy**

- **Stars placed in 3D, drawn once onto a 2D canvas (chosen).** Real
  perspective and tilt, no WebGL context, no three.js on every page, no cost
  after the first paint.
- A static three.js canvas: a second WebGL context under the Field's map
  (browsers cap them) and the 3D bundle on every signed-in page.
- An image file: the repo has no image assets and it would not match the palette exactly.

## Design

**Sign-in scene.** `AuthShell` shows a new lazy `AuthScene3D` where it showed
`OrbitScene`. It is a fiber `Canvas` holding `Scene` with fixed sample data: one
planet, five satellites over the three orbits, six launches, rings labelled
1 day / 3 days / 7 days. `Scene` gains an `interactive` prop (default true);
false leaves out the drag controls and pointer targets and turns the view
slowly by itself. The camera framing gains an optional distance so the scene
can sit larger on the page.

`OrbitScene` (SVG) stays: it shows while the 3D chunk loads, where there is
no WebGL, and if the scene fails (error boundary, lost context, shader
error). Reduced motion holds the 3D scene still and draws on demand.
The canvas is `aria-hidden`; a visually hidden sentence carries the
description the SVG's label gave.

`supportsWebGL` moves from `features/field/lib` to `src/lib`, since two
features now use it.

**Galaxy.** `lib/galaxy.ts` is pure maths: a seeded list of stars for a
two-armed spiral with a bulge (position in the disc, a little thickness,
brightness, warm or bronze), and a projection that tilts the disc and applies
perspective. `components/Galaxy.tsx` draws them once onto a canvas with
additive blending, plus a soft core glow, and redraws only on resize.
`StarField` drops the planet and orbits; `AppShell` places `Galaxy` in the same
corner, fading at its edges so it never fights the reading column.

## Left to the builder

Star counts, arm tightness, tilt, sizes, and the sample data's exact values:
tuned by eye in the browser.

## Testing

`galaxy.ts` (deterministic, stars inside the disc, projection shrinks with
depth), `AuthShell` (falls back to the SVG without WebGL), `StarField` (no
planet). The look is checked in a browser, including reduced motion and a
phone width.
