# Orbit Field map in 3D

Date: 2026-12-13. Approved by the owner in conversation ("go ahead").
Builds on `2026-12-12-orbit-field-map-design.md`; everything there still holds
unless this says otherwise.

## Intent

The owner wants the map to look realistic and, if possible, be 3D that you can
move. The flat drawing reads as a diagram; this should read as a place.

## Goals

1. The map is a lit 3D scene: your planet, your satellites circling it, your
   launches travelling away, in real depth.
2. You can move it: drag to turn, scroll or pinch to zoom.
3. Everything the flat map does still works: pointing pauses the motion,
   satellites and launches show their cards, clicking opens the planet or the
   conversation, the zoom control sets the age rings.

## Non-goals

- Photographic textures. "Realistic" here is convincing lit bodies in space,
  in Orbit's palette, not Earth imagery.
- Post-processing (bloom, depth of field). Glow is faked with sprites.
- Other planets' maps, physics, collisions.

## Anti-goals

- A map that is unusable without a mouse or without WebGL.
- A heavy library in the bundle of someone who never opens the map.

## Approaches

- **three.js through `@react-three/fiber` (chosen).** Real lighting and
  depth, and the scene stays ordinary React.
- CSS 3D transforms on the SVG: cheap, but flat discs cannot look lit.
- Pre-rendered images or video: looks real, but cannot be moved or show data.

`@react-three/drei` was considered for its controls and helpers and left out:
the scene needs only orbit controls, which three.js ships itself, so one
fewer dependency.

## Design

**Loading.** The 3D scene is a lazy chunk, fetched only when the Map view is
opened on a device with WebGL. Without WebGL, or if the scene fails, the
existing flat `FieldMap` is shown instead. It stays in the codebase as that
fallback.

**Bodies.** Planet surfaces are generated in a shader from the planet's own
colour (the hue of its monogram tone) and a seed from its handle, so no two
look alike and there are no image files. One fixed light gives every body a
day side and a night side; a rim glow stands in for atmosphere. Each body
turns on its axis.

**Layout.** The flat map's maths (`lib/map.ts`) still decides distances and
angles; `lib/map3d.ts` lifts them into space. Satellites ride three tilted
orbits. Launches sit at their age's distance, in the direction their id
gives, a little above or below the plane. Age rings lie flat in the plane,
labelled.

**Launches** are small bright bodies with a fading tail pointing home. They
fly out from the planet when the map opens.

**Moving it.** Drag turns the scene around your planet; scroll or pinch
zooms, within limits. Left alone it turns slowly by itself.

**Pausing.** As before: the cursor over the map, an open card, or the Pause
button stops the motion (orbits, spin and the slow turn). Dragging still
works while paused. With reduced motion nothing moves by itself.

**Cards.** Pointing at a satellite or a launch opens the same cards as the
flat map, anchored where the pointer is. Clicking a satellite opens its
planet; clicking a launch opens its conversation. On touch, the first tap
shows the card, and the card's own button goes there. A drag is not a click.

**Without a pointer.** A 3D canvas cannot be tabbed through. A "List" button
on the scene opens a panel naming every satellite (a link to its planet) and
every launch on the map (a button that opens its conversation). This is how
keyboard and screen-reader users reach them.

## Constraints

- Project rules: no `style={{}}`, no new CSS files, Orbit's words.
- Planet hues live in `styles.css` as tokens; the shader needs numbers, so
  `lib/map3d.ts` repeats the six hues. A test pins them to the stylesheet.

## Testing

WebGL does not run in the unit-test environment. Unit tests cover the
maths, the WebGL check, the fallback choice and the list panel. The scene
itself is checked in a real browser.

## Left to the builder

Sizes, speeds, camera limits, shader detail.

## After review

An independent read of the first build changed these:

- Planet colours go through a real OKLCH conversion (`oklch` in `lib/map3d.ts`), so a body is the colour of its monogram. The hue numbers had been fed to HSL.
- The planet blocks the pointer: what is behind it cannot be hovered or clicked.
- No cards open while the scene is being dragged.
- Held still (hovered, paused, card open, reduced motion) the scene draws only when something changes, not every frame.
- A lost graphics context or a shader that will not build swaps in the flat map (`onFail`); neither throws, so the error boundary alone missed them.
- The wheel scrolls the page once the zoom is at its limit in that direction. Touch on the map still turns the scene only; on a short phone, scroll from beside or below it.
- A resize keeps the zoom. The slow turn is the same speed at any refresh rate. The List closes when a launch is picked.

Left as they are: no keyboard way to turn or zoom (the List reaches everything); ring labels may be drawn in the fallback font if the mono font arrives late; touch cannot scroll the page from on top of the map.

