# Orbit: 3D sign-in scene and a galaxy in the sky — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sign-in and sign-up show the Field's 3D planet scene, and the signed-in sky has a static, 3D-looking galaxy where the corner planet was.

**Architecture:** The Field's `Scene` gains a non-interactive mode and is mounted, lazily, in the auth shell with sample data; the SVG scene stays as the loading and no-WebGL fallback. The galaxy is seeded 3D points projected in plain maths and painted once on a 2D canvas.

**Tech Stack:** React 19, three.js via `@react-three/fiber`, Tailwind, Vitest + Testing Library. All paths below are under `apps/web/orbit/src/`.

**Spec:** `docs/superpowers/specs/2026-12-13-orbit-auth-3d-galaxy-design.md`

## Global Constraints

- Tailwind classes only; no new CSS outside the two global theme files.
- three.js must stay out of the entry bundle: anything importing `three` or `@react-three/fiber` is reached only through `lazy()`.
- No new dependencies.
- Tests live in `__tests__/` beside the folder they test. Run with `bun nx test @nauilabs/orbit`; typecheck with `bun nx typecheck @nauilabs/orbit`; lint with `bun nx lint @nauilabs/orbit`.
- Orbit vocabulary in copy: planet, satellite, launch.

## Review Focus

1. No WebGL on sign-in: the SVG scene shows and the form works. (Task 2 test.)
2. The 3D chunk fails to download or the context is lost: the SVG scene comes back, no blank page. (Task 2 test for the boundary; `onFail` checked by hand.)
3. Reduced motion: the sign-in scene holds still and draws on demand. (Browser check, Task 4.)
4. Window resize or a phone rotating: the galaxy redraws sharp at the new size and device pixel ratio, without stretching. (Browser check, Task 4.)
5. A 2D canvas context that is unavailable (jsdom, odd browsers): `Galaxy` renders an empty canvas and does not throw. (Task 3 test.)

---

### Task 1: `Scene` can run without pointer interaction

**Files:**
- Move: `features/field/lib/webgl.ts` → `lib/webgl.ts`, and its spec to `lib/__tests__/webgl.spec.ts`; update imports in `FieldMapView.tsx` and its spec (`#lib/webgl`).
- Modify: `features/field/components/map3d/Scene.tsx`

**Interfaces:**
- Produces: `Scene` props `interactive?: boolean` (default `true`) and `distance?: number` (default `18.5`, the camera's starting distance). With `interactive={false}`: no `Controls`, no `Target` meshes; a group wrapping everything but `Framing` turns about y at the same pace auto-rotate gave (0.4 × 2π/60 rad per second of the scene clock), so it stops with `still`. `onPoint`, `onLeave`, `onPick`, `onGrab` become optional.
- Produces: `supportsWebGL(): boolean` from `#lib/webgl`.

- [ ] **Step 1:** Move `webgl.ts` and its spec; fix imports. Run the tests: all pass.
- [ ] **Step 2:** Add the two props to `Scene` as described. `Framing` takes `distance`.
- [ ] **Step 3:** Typecheck, lint, test: all pass (no behaviour change for the Field).
- [ ] **Step 4:** Commit: `refactor(orbit): the 3D scene can run without a pointer; webgl check shared`

### Task 2: The sign-in scene

**Files:**
- Create: `features/auth/components/AuthScene3D.tsx` (default export, lazy-loaded)
- Create: `features/auth/components/AuthBackdrop.tsx`
- Modify: `features/auth/components/AuthShell.tsx`
- Test: `features/auth/components/__tests__/AuthBackdrop.spec.tsx`

**Interfaces:**
- Consumes: `Scene` (`interactive`, `distance`), `supportsWebGL`, `useReducedMotion`, `OrbitScene`, `ORBITS_3D`/`WORLD`/`launchPoint` from `features/field/lib/map3d`, `ringsFor` from `features/field/lib/map`.
- Produces: `AuthBackdrop({ className?: string })`: renders `OrbitScene` when `supportsWebGL()` is false, on error, or after `onFail`; otherwise `Suspense` (fallback `OrbitScene`) around lazy `AuthScene3D`. `AuthScene3D({ onFail, className })`.

- [ ] **Step 1: Failing tests** in `AuthBackdrop.spec.tsx`, with `#lib/webgl` mocked:
  - `supportsWebGL` false → the SVG with accessible name starting "A planet labelled You" is in the document.
  - `supportsWebGL` true and `./AuthScene3D` mocked to throw on render → the same SVG is shown.
  - `supportsWebGL` true and `./AuthScene3D` mocked to a stub → the stub is shown and the SVG is not.
- [ ] **Step 2:** Run: fail (no `AuthBackdrop`).
- [ ] **Step 3:** Write `AuthScene3D`: a `Canvas` (`alpha`, `dpr [1, 2]`, same camera as `FieldMap3D`) with `Scene interactive={false}`, `still={reducedMotion}`, `frameloop` `'demand'` under reduced motion else `'always'`, `onCreated` wiring `webglcontextlost` and `gl.debug.onShaderError` to `onFail`. Sample data as module constants: planet tone 0; five satellites (orbit 0: one; orbit 1: two; orbit 2: two; tones spread 1–5, fixed seeds and starts); six launches placed with `launchPoint` at fixed ids and radii between the rings; rings from `ringsFor` with labels `1 day`, `3 days`, `7 days`. Wrapper is `aria-hidden`; a sibling `sr-only` paragraph: "A planet at the centre. Satellites, the people who follow you, circle it on tilted orbits. Launches leave the planet and drift outward past rings marked 1 day, 3 days and 7 days."
- [ ] **Step 4:** Write `AuthBackdrop` (error boundary as in `FieldMapView`'s `MapBoundary`) and use it in `AuthShell` in place of `OrbitScene`, same wrapper and classes.
- [ ] **Step 5:** Tests, typecheck, lint: pass.
- [ ] **Step 6:** Commit: `feat(orbit): sign-in and sign-up show the Field's 3D scene`

### Task 3: The galaxy

**Files:**
- Create: `lib/galaxy.ts`, `components/Galaxy.tsx`
- Modify: `components/StarField.tsx` (remove the planet group, its gradient and its comment line), `features/shell/components/AppShell.tsx`
- Test: `lib/__tests__/galaxy.spec.ts`, `components/__tests__/Galaxy.spec.tsx`

**Interfaces:**
- Produces, in `lib/galaxy.ts`:
  - `interface GalaxyStar { x: number; y: number; z: number; size: number; alpha: number; warm: boolean }` — disc in the x–z plane, radius ≤ 1, y is thickness.
  - `galaxyStars(count: number, seed?: number): GalaxyStar[]` — two logarithmic spiral arms plus a central bulge, seeded (same generator shape as `StarField`'s `seeded`).
  - `project(star, view: { tilt: number; roll: number; distance: number }): { x: number; y: number; scale: number }` — rotate about x by `tilt`, about the view axis by `roll`, then perspective divide; `scale` is `distance / (distance + depth)`.
- Produces: `Galaxy({ className?: string })` — an `aria-hidden` `<canvas>` painted once in an effect and again from a `ResizeObserver`; additive (`globalCompositeOperation = 'lighter'`); a radial core glow first, then stars; colours warm white `247 241 233` and bronze `184 152 114`.

- [ ] **Step 1: Failing tests** in `galaxy.spec.ts`:
  - `galaxyStars(500)` deep-equals `galaxyStars(500)`; differs from `galaxyStars(500, 2)`.
  - every star: `Math.hypot(x, z) <= 1`, `Math.abs(y) <= 0.2`, `0 < alpha <= 1`, `size > 0`.
  - more than half of the stars lie within radius 0.5 (density falls off outward).
  - `project` with `tilt: 0, roll: 0`: a star at `z = 0.5` has a smaller `scale` than one at `z = -0.5`; with `tilt: Math.PI / 2` a star at `(0, 0, 1)` projects to `x ≈ 0`.
- [ ] **Step 2: Failing test** in `Galaxy.spec.tsx`: renders a canvas with `aria-hidden="true"` and does not throw when `getContext` returns `null`.
- [ ] **Step 3:** Run: fail.
- [ ] **Step 4:** Implement `galaxy.ts`, then `Galaxy.tsx` (canvas backing size = CSS size × `devicePixelRatio`, capped at 2).
- [ ] **Step 5:** Remove the planet from `StarField`; in `AppShell`, after `<StarField />`, place `<Galaxy />` fixed in the bottom-right, bleeding off the corner, with a radial mask so its edges fade.
- [ ] **Step 6:** Tests, typecheck, lint: pass.
- [ ] **Step 7:** Commit: `feat(orbit): a galaxy in the corner of the sky, in place of the far planet`

### Task 4: Look at it, tune it, document it

- [ ] **Step 1:** Run the app; check sign-in, sign-up, Field, Explore at desktop and phone widths, and with reduced motion emulated. Tune star count, arm tightness, tilt, galaxy size and the sign-in camera `distance` by eye. The form's text must stay legible over the scene.
- [ ] **Step 2:** Confirm in the build output that `three` is not in the entry chunk.
- [ ] **Step 3:** Update `apps/web/orbit/docs/architecture.md` where it describes the auth scene or the sky, if it does.
- [ ] **Step 4:** Tests, typecheck, lint; commit; push; PR into `dev` assigned to `nauijohn` with the results in the body.
