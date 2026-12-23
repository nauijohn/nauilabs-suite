# First Light Implementation Plan

> **For agentic workers:** implement this task by task, in order, ticking the checkboxes. If you have the superpowers skills, use superpowers:executing-plans.

**Goal:** A landing page for a made-up lever espresso machine where the visitor pulls a real-feeling shot and the sun rises as it pours.

**Architecture:** `src/lib/shot.ts` holds the coffee maths and `src/lib/pour.ts` holds one small store for the shot in progress; neither knows about React or 3D. React renders controls and copy from the store. A lazy-loaded three.js stage reads the same store every frame. Without the stage, everything still works.

**Tech Stack:** React 19, Vite 8, Tailwind v4, `@nauilabs/ui`, three 0.187 with `@react-three/fiber` 9.8, Vitest, Testing Library. No router, backend, drei, physics or animation library.

**Spec:** `docs/superpowers/specs/2026-12-23-first-light-design.md`. Read it first; it holds the copy, phases, colours and fallbacks.

## Global Constraints

- Follow `CLAUDE.md`, `.claude/rules/git-workflow.md` and `.claude/rules/web-apps.md`. Copy the app setup from `apps/web/tuesday`, not Strata, whose styling is older.
- App in `apps/web/first-light`, package `@nauilabs/first-light`, dev port 4208, preview port 4308, both `strictPort: true`.
- Tailwind classes only: no `style={{}}` and no CSS file except `src/styles.css`. One exception: the frame loop may set `opacity` on the daylight layer through a ref. Controls come from `@nauilabs/ui`; don't change that package.
- Outside the app, change only root `tsconfig.json` (one reference) and `bun.lock`.
- Text meets WCAG AA. Works from 320 px wide. Touch targets at least 44 px. Respects `prefers-reduced-motion`.
- Page JavaScript without the 3D chunk ≤ 150 KB gzipped. The 3D chunk loads after first paint. Files in `public/models` total ≤ 900 KB (now 860 KB).
- No invented reviews, awards, customer counts or performance claims.
- Commits: conventional style, scope `first-light`.

## Review Focus

1. The tab is hidden mid-pour: the shot waits and does not jump to 60 g. Task 1.
2. A lever drag is interrupted (pointer cancelled, Escape): the lever springs back and nothing pours. Tasks 1 and 4.
3. The model fails to load or WebGL is missing: the visitor can still pull a shot and get a result. Tasks 2 and 3.
4. "Take the glass" is pressed twice, or as it reaches 60 g: exactly one result. Task 1.
5. On a phone, dragging near the machine to scroll must scroll. Only the lever handle captures the gesture. Task 4.

## Already done and checked

These files are in the branch. Don't download or regenerate them.

| File                                         | What it is                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `public/models/machine.glb` (481 KB)         | Machine, meshopt-compressed with WebP textures. Needs `MeshoptDecoder` from `three/addons/libs/meshopt_decoder.module.js`.     |
| `public/models/studio.hdr` (379 KB)          | Lighting. Load with `HDRLoader` from `three/addons/loaders/HDRLoader.js`, equirectangular mapping, as `scene.environment`.     |
| `public/sounds/{pour,grind,clank,steam}.mp3` | Trimmed and levelled. Pour is 13 s. Levels were set by measurement, not by ear.                                                |
| `art-source/`                                | Untouched originals. Not served.                                                                                               |
| `docs/superpowers/plans/first-light/`        | Mock-ups, and `hero-spike.html`, the throwaway code that drew them. Read it for lighting, materials and camera; don't ship it. |

Made with: `gltf-transform optimize in.glb machine.glb --compress meshopt --texture-compress webp --texture-size 1024 --join false --flatten false --palette false --instance false --simplify false`

**Machine facts** (1 unit = 1 cm, Y up, front faces −X):

- Nodes: `wgsby-cm1-base`, `wgsby-cm1-transp` (the hood), `wgsby-cm1-lever`, `wgsby-cm1-flask` (the handle and spouts). They share one material.
- The file marks that material as transparent, which makes the body look see-through. Clone it per mesh. For all but the hood set `transparent = false`, `depthWrite = true`. For the hood set `depthWrite = false`; its `color` is the tint.
- Lever pivot (−7.43, 45.35, 0). Put the lever in a group there and rotate the group about world Z: 0 is up, +1.35 rad is fully down, towards the viewer.
- Two spouts, tips at (−7.46, 21.03, ±2.43). Drip tray top at y = 15.23. The gap is 5.8 cm.
- Glass: draw it in code, centred at (−7.46, 15.23, 0), 5.4 cm tall, inner radius 2.9 so both streams land inside. Coffee depth is `grams / (π · 2.9²)` cm, about 2.3 cm at 60 g, with a crema layer on top.
- The pressure gauge is painted on. Show pressure in the panel, not on the gauge.

**Camera:** field of view 26. Position = target + D · (sin a · cos e, sin e, cos a · cos e). The hero values are checked against the mock-ups; the others are starting points to tune by eye.

| View                                                     | a    | e    | D   | Target    |
| -------------------------------------------------------- | ---- | ---- | --- | --------- |
| Hero, desktop (machine shifted right by 20% of width)    | −1.0 | 0.13 | 172 | 0, 34, 0  |
| Hero, phone (move down until the lever clears the intro) | −1.0 | 0.13 | 235 | 0, 34, 0  |
| Lever                                                    | −0.9 | 0.15 | 90  | −7, 52, 0 |
| Spring                                                   | −0.8 | 0.08 | 75  | −7, 36, 0 |
| Glass                                                    | −0.8 | 0.08 | 60  | −6, 22, 1 |
| Hood                                                     | −1.2 | 0.2  | 125 | 4, 50, 0  |

Keep `a` between −2.3 and −0.5 so the "Willoughsby" name on the back stays hidden.

## Files

```
apps/web/first-light/
  package.json  index.html  vite.config.mts  tsconfig*.json  .oxlintrc.json  CREDITS.md  README.md
  public/favicon.svg  public/licenses/  public/stills/{dawn,day}.jpg
  src/main.tsx  src/app.tsx  src/styles.css
  src/lib/shot.ts        extraction, pressure, flow, taste
  src/lib/pour.ts        the shot in progress
  src/lib/copy.ts        taste headlines, explanations, advice, grind names
  src/lib/hoods.ts       Amber, Smoke, Sea
  src/lib/sound.ts       opt-in playback
  src/lib/webgl.ts       supportsWebGL(), copied from Strata
  src/hooks/use-pour.ts  React binding and the clock
  src/components/        site-header, hero, shot-panel, result, stage-slot, still-stage,
                         tour, mornings, puck-diagram, reserve, site-footer (.tsx)
  src/stage/             stage.tsx, machine.tsx, glass.tsx, camera.ts, lever-drag.ts
```

Tests sit beside what they test as `*.test.ts(x)`.

Commands, from the repository root: `bun nx test @nauilabs/first-light`, and the same for `lint`, `build` and `typecheck`. If Nx stops on a TypeScript sync problem in another project, add `--skipSync`.

---

### Task 1: App shell and the shot

**Produces:**

```ts
// shot.ts: as given in Step 2
// pour.ts
export type Phase = 'ready' | 'pulling' | 'pouring' | 'done';
export interface PourState {
  phase: Phase;
  grind: number;
  pull: number;
  grams: number;
  last: Shot | null;
  previous: Shot | null;
  dawned: boolean;
}
export interface PourStore {
  getState(): PourState; // new object only when something changed
  subscribe(listener: () => void): () => void;
  setGrind(grind: number): void; // ready only
  drag(pull: number): void; // ready or pulling; clamps 0 to 1
  release(): void; // pulling only
  cancel(): void; // pulling only: back to ready, pull 0
  tick(ms: number): void; // pouring only
  take(): void; // pouring only
  reset(): void; // done only: ready, pull 0, grams 0
}
export function createPour(): PourStore;
export function leverAngle(state: PourState): number; // radians, 0 to 1.35
export function daylight(state: PourState): number; // 0 to 1
export function shownPressure(state: PourState): number; // bar
```

- [x] **Step 1: Scaffold.** Use the workspace's Nx generator, then match Tuesday's config, `#components/*`, `#hooks/*` and `#lib/*` imports, font setup and TypeScript references, adding `#stage/*`. Dependencies: Tuesday's, with `@fontsource/federo` and `@fontsource-variable/figtree` as the fonts, plus Strata's versions of `three`, `@react-three/fiber` and `@types/three`. Put the spec's colours in `src/styles.css`. Render the header and headline.

- [x] **Step 2: Add `src/lib/shot.ts`** exactly as below. It has been run and fitted; don't tune it.

```ts
export type Taste = 'sour' | 'balanced' | 'bitter' | 'uneven';
/** grind: 1 (finest) to 11 (coarsest). pull: 0 to 1, how far the lever was drawn. grams: coffee in the glass. */
export interface Shot {
  grind: number;
  pull: number;
  grams: number;
}

export const DOSE_G = 20;
export const MAX_GRAMS = 60;
export const MIN_PULL = 0.25;
export const SWEET = { low: 17, high: 23 } as const;
/** The pour runs this many times faster than real life. */
export const PLAYBACK = 3;

const grindSetting = (grind: number) => 1.1 + (grind - 1) * 0.29;
export const pressureBar = (pull: number) =>
  4 + Math.min(1, Math.max(0, pull)) * 5;

export function gramsPerSecond({
  grind,
  pull,
}: Pick<Shot, 'grind' | 'pull'>): number {
  return (40 * grindSetting(grind) * pressureBar(pull)) / (46 * 6);
}

/** Percentage of the dry coffee that ends up in the glass. */
export function extraction({ grind, pull, grams }: Shot): number {
  const gs = grindSetting(grind);
  const clogging = gs >= 1.7 ? 1 : (gs / 1.7) ** 1.25;
  const rate =
    0.81 * (1.7 / gs) ** 0.76 * clogging * (6 / pressureBar(pull)) ** 0.12;
  return 28 * (1 - Math.exp((-rate * grams) / DOSE_G));
}

export function taste(shot: Shot): Taste {
  if (shot.grind <= 2 && pressureBar(shot.pull) >= 7) return 'uneven';
  const percent = extraction(shot);
  if (percent < SWEET.low) return 'sour';
  return percent > SWEET.high ? 'bitter' : 'balanced';
}
```

- [x] **Step 3: Test it in `shot.test.ts`.** At pull 0.4 (6 bar) and 40 g, grinds 1 to 5 all fall between 20 and 23, and grind 3 beats both 1 and 5. Grind 2 pours slower than grind 9. Then:

```ts
expect(taste({ grind: 9, pull: 1, grams: 30 })).toBe('sour');
expect(taste({ grind: 4, pull: 1, grams: 36 })).toBe('balanced');
expect(taste({ grind: 4, pull: 1, grams: 60 })).toBe('bitter');
expect(taste({ grind: 1, pull: 1, grams: 36 })).toBe('uneven');
expect(taste({ grind: 1, pull: 0.25, grams: 36 })).toBe('balanced');
```

- [x] **Step 4: Write failing tests for the store in `pour.test.ts`.**

```ts
const poured = (grams: number) => {
  const pour = createPour();
  pour.drag(1);
  pour.release();
  while (pour.getState().phase === 'pouring' && pour.getState().grams < grams)
    pour.tick(16);
  return pour;
};
it('starts ready at grind 9 before dawn', () => {
  expect(createPour().getState()).toMatchObject({
    phase: 'ready',
    grind: 9,
    pull: 0,
    grams: 0,
    last: null,
    dawned: false,
  });
});
it('springs back when released too early', () => {
  const pour = createPour();
  pour.drag(0.2);
  pour.release();
  expect(pour.getState()).toMatchObject({
    phase: 'ready',
    pull: 0,
    last: null,
  });
});
it('springs back when cancelled', () => {
  const pour = createPour();
  pour.drag(0.9);
  pour.cancel();
  expect(pour.getState()).toMatchObject({ phase: 'ready', pull: 0 });
});
it('locks the grind while pouring', () => {
  const pour = poured(10);
  pour.setGrind(2);
  expect(pour.getState().grind).toBe(9);
});
it('does not jump ahead after a long gap', () => {
  const pour = poured(5);
  const before = pour.getState().grams;
  pour.tick(60_000);
  expect(pour.getState().grams - before).toBeLessThan(2); // a tick counts at most 100 ms
});
it('finishes once, at 60 g', () => {
  const pour = poured(61);
  pour.take();
  expect(pour.getState()).toMatchObject({
    phase: 'done',
    grams: 60,
    previous: null,
    dawned: true,
  });
});
it('keeps the last two shots and stays in daylight', () => {
  const pour = poured(20);
  pour.take();
  pour.reset();
  expect(daylight(pour.getState())).toBe(1);
  pour.drag(1);
  pour.release();
  pour.tick(100);
  pour.take();
  expect(pour.getState().previous?.grams).toBeGreaterThanOrEqual(20);
});
```

Also assert: `leverAngle` is 1.35 at a full pull, falls as grams rise, and is 0 at 60 g; before the first finished shot `daylight` is `min(1, grams / 30)`; `shownPressure` goes from 9 to 5.4 over a full pull; `take()` twice leaves one result.

- [x] **Step 5: Implement `pour.ts`** until they pass. `last` and `previous` move along in `take()`. `take()` runs by itself at `MAX_GRAMS`.

- [x] **Step 6:** Run test, lint, typecheck and build. Commit `feat(first-light): add app shell and shot model`, with the asset files.

### Task 2: Hero that works without 3D

**Consumes:** Task 1. **Produces:** `usePour(): { state: PourState; pour: PourStore; pullWith(strength: 'gentle' | 'full'): void }`; `<StageSlot>`, which shows `<StillStage>` until the 3D stage is ready; `src/lib/copy.ts` with `TASTES: Record<Taste, { headline: string; explanation: string }>`, `advice(shot: Shot): string` and `grindName(grind: number): string` (1–2 Very fine, 3–4 Fine, 5–7 Medium, 8–11 Coarse).

- [x] **Step 1: `usePour`.** One store per page through `useSyncExternalStore`. A `requestAnimationFrame` clock runs only while pouring and stops while `document.hidden`. `pullWith` swings to 0.25 or 1 over 500 ms then releases; under reduced motion it does so at once. Displayed grams update at most ten times a second; the stage reads the store directly.

- [x] **Step 2: Failing tests in `hero.test.tsx`**, with fake timers and `supportsWebGL` returning false:
  - "Pull the lever", then "Take the glass", shows a result with a percentage and "Pull another".
  - With grind 9 and a full pull taken at about 30 g, the result heading is "Sharp and sour." and the advice is "Try a finer grind."
  - The grind slider is disabled while pouring.
  - "Pull another" returns to ready, moves focus to the main button and keeps the chosen grind.
  - The second result shows "Last time:" with the first result.
  - The status region announces "Pouring" and the result, and never the running grams.

- [x] **Step 3: Build `hero`, `shot-panel`, `result`, `still-stage`.** Layout and phases follow the spec and mock-ups. Text colour swaps from cream to coffee only while the headline is faded out, so it is never read against a half-lit sky. The result is an `h2`; the page keeps one `h1`. `still-stage` shows the still image and an SVG glass that fills. Use the mock-up JPGs as stand-ins until Task 3 makes the real stills.

- [x] **Step 4:** Check by keyboard only at 1440, 768, 375 and 320 px. Run the four targets. Commit `feat(first-light): pull a shot from the hero`.

### Task 3: The 3D stage

**Consumes:** `PourStore`, `leverAngle`, `daylight`. **Produces:** default export `Stage({ pour, view, hood, reducedMotion, onReady, onError })` in `stage.tsx`; `ViewName = 'hero' | 'lever' | 'spring' | 'glass' | 'hood'` and `viewFor(name: ViewName, aspect: number)` in `camera.ts`; `HoodId = 'amber' | 'smoke' | 'sea'` and `HOODS` in `hoods.ts` (starting tints `#ff9a3a`, `#8d8f94`, `#4fa3a5`).

- [x] **Step 1: Test `camera.ts`:** every view keeps `a` between −2.3 and −0.5, and the hero moves further back when the aspect ratio is below 1.

- [x] **Step 2: `machine.tsx`.** Load, split materials and group the lever as described under Machine facts. Lighting before dawn and by day follows `hero-spike.html`; blend between them by `daylight`.

- [x] **Step 3: `glass.tsx`.** Glass, coffee, crema and two streams. The streams reach from the spout tips to the coffee surface, show only while pouring, start dark and lighten as the shot runs. The glass slides in when a pull starts.

- [x] **Step 4: `stage.tsx`.** Load it with `React.lazy` after first paint, only when `supportsWebGL()`. A transparent canvas sits over the sky layers; the daylight layer's opacity follows `daylight`. Pixel ratio is capped at 2. Render on demand, not constantly, when idle; stop when off screen. Dispose of everything on unmount. On a load error or lost context call `onError` and return to `still-stage`, keeping the shot in progress.

- [x] **Step 5: Test `stage-slot.test.tsx`** with a mocked stage: `onError` mid-pour shows the still, and the shot can still be taken.

- [x] **Step 6: Make the real stills** from the finished stage at 1600×1000, before dawn and by day, as JPGs under 200 KB each in `public/stills`. They replace the stand-ins and serve as the social image.

- [x] **Step 7:** Compare with the mock-ups side by side. The streams must leave the spouts and land in the glass. Record frame rate on a throttled phone profile while pouring; aim for 50 or more. Commit `feat(first-light): add live machine stage`.

### Task 4: Drag the lever, and sound

**Produces:** `pullFromDrag(startY: number, y: number, travel: number): number` in `lever-drag.ts`; `sound.ts` with `setEnabled(on: boolean)`, `play(name: 'grind' | 'clank' | 'steam')`, `startPour()`, `stopPour()`.

- [x] **Step 1: Test `pullFromDrag`:** no movement gives 0, upward movement gives 0, `travel` or more gives 1, half gives 0.5.

- [x] **Step 2: Drag.** An invisible, generous hit area (at least 44 px on screen) follows the lever handle. Pointer down captures the pointer and drags; up releases; `pointercancel`, lost capture and Escape cancel. Only that area has `touch-action: none`, so swiping anywhere else scrolls. Use a grab cursor, and a short one-time nudge of the lever after load as a hint, except under reduced motion.

- [x] **Step 3: Sound.** Off by default with a labelled toggle in the header. Nothing downloads until it is turned on. Grind plays when the slider settles, clank at the bottom of the pull, pour while pouring, steam softly when done. Turning it off, or hiding the tab, silences everything. Test that nothing plays while disabled and that `stopPour` follows `take()`.

- [x] **Step 4:** Check mouse, touch and pen by emulation at 375 px. Commit `feat(first-light): add lever dragging and sound`.

### Task 5: Tour, four mornings, reserve, footer

**Consumes:** `Stage`'s `view` and `hood`; `PourStore`; `TASTES`.

- [x] **Step 1: Tour.** The stage is one sticky element shared by the hero and tour, never two canvases. `IntersectionObserver` picks the view; the camera eases over about 900 ms, or cuts under reduced motion. On phones the text sits on paper cards below the machine. The hood picker is a labelled radio group.

- [x] **Step 2: Four mornings.** `PuckDiagram({ taste })` is an SVG drawn from fixed data, not random. "Try this one" is ignored while pouring; otherwise it resets if needed, sets the grind and strength from the spec's table, scrolls to the hero and focuses the main button. The hero then shows the card's hint, such as "Take the glass at 36 g", until the shot is done. Test the Balanced card end to end, pouring to 36 g, and expect "Sweet and even."

- [x] **Step 3: Reserve.** The name must not be blank and the email must look valid; errors sit by their fields and focus goes to the first one. Test an invalid submit, a valid one, that the chosen hood is shown, and that no network request or storage write happens.

- [x] **Step 4: Footer and `CREDITS.md`.** Credit, saying what was changed where relevant:

| Asset           | Source                                                                                                                                                                                                      | Licence                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Machine         | [Willoughsby Coffee Maker 1](https://sketchfab.com/3d-models/willoughsby-coffee-maker-1-f6d95cb77fe74da494e440d7a523e7da) by Kuba Wójcik. Compressed, textures reduced, materials adjusted, lever animated. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Lighting        | [Studio Small 08](https://polyhaven.com/a/studio_small_08), Poly Haven. Reduced to 512×256.                                                                                                                 | CC0                                                       |
| Pour            | [lori.mortimer, 706945](https://freesound.org/people/lori.mortimer/sounds/706945)                                                                                                                           | CC0                                                       |
| Grind           | [alexanderdanner, 418790](https://freesound.org/people/alexanderdanner/sounds/418790)                                                                                                                       | CC0                                                       |
| Lever clank     | [BMacZero, 94127](https://freesound.org/people/BMacZero/sounds/94127)                                                                                                                                       | CC0                                                       |
| Steam           | [wubitog, 234782](https://freesound.org/people/wubitog/sounds/234782)                                                                                                                                       | CC0                                                       |
| Federo, Figtree | Fontsource packages                                                                                                                                                                                         | SIL OFL 1.1; put both licence texts in `public/licenses`  |

- [ ] **Step 5:** Commit `feat(first-light): complete the product page`.

### Task 6: Finish and deliver

- [ ] **Step 1: Look hard at it.** View every section at 1440, 768, 375 and 320 px, before dawn and by day, and fix what looks weak. Then check reduced motion, WebGL disabled, a blocked `machine.glb`, keyboard only, and 200% zoom.
- [ ] **Step 2: Measure.** Axe reports no violations. Record gzipped page JavaScript, the 3D chunk and pour frame rate.
- [ ] **Step 3: Slow machines.** GitHub's runner is much slower than this Mac: Tuesday's PR failed there on one UI test that passed locally. Drive pours with fake timers or the store, not long click loops, and keep every UI test under a second locally.
- [ ] **Step 4:** Write `README.md` in the style of Tuesday's, including where to change the name and price.
- [ ] **Step 5:** Fetch and merge `origin/dev`; if `bun.lock` conflicts, regenerate it with `bun install`. Run `bun nx affected -t lint test build typecheck --base=origin/dev` and `bun nx test @nauilabs/backend`.
- [ ] **Step 6:** Push and open a PR into `dev`, assigned to `nauijohn`, with results, measurements and desktop, phone, dawn and day screenshots. **Wait for CI to finish and fix any failure.** Stop any servers you started. Don't merge.
