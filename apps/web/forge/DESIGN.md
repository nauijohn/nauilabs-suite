---
name: Forge
description: "A compact aluminum keyboard, made to be examined."
colors:
  night: "#111619"
  night-raised: "#1b2225"
  alloy: "#c9c8be"
  alloy-light: "#ece9de"
  ink: "#16191a"
  muted-on-alloy: "#464a49"
  muted-on-night: "#b6bbb7"
  signal: "#e5a044"
  signal-ink: "#35220f"
typography:
  display:
    fontFamily: "Archivo Variable, sans-serif"
    fontSize: "clamp(3.6rem, 8vw, 6rem)"
    fontWeight: 780
    lineHeight: 0.91
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Archivo Variable, sans-serif"
    fontSize: "clamp(2.75rem, 6.2vw, 5.75rem)"
    fontWeight: 780
    lineHeight: 0.96
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Archivo Variable, sans-serif"
    fontSize: "clamp(2rem, 4vw, 3.75rem)"
    fontWeight: 700
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Public Sans Variable, sans-serif"
    fontSize: "clamp(1rem, 1.4vw, 1.15rem)"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Public Sans Variable, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.08em"
rounded:
  control-pill: "999px"
  keycap: "8px"
spacing:
  page-gutter: "clamp(1.25rem, 5vw, 5rem)"
  section-major: "clamp(7rem, 12vw, 11rem)"
  section-object: "clamp(6rem, 11vw, 10rem)"
  copy-gap: "2rem"
components:
  button-light:
    backgroundColor: "{colors.alloy-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control-pill}"
    padding: "0.68rem 1.15rem"
  button-light-hover:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control-pill}"
    padding: "0.68rem 1.15rem"
  button-dark:
    backgroundColor: "{colors.night}"
    textColor: "{colors.alloy-light}"
    rounded: "{rounded.control-pill}"
    padding: "1rem 1.5rem"
  button-dark-hover:
    backgroundColor: "{colors.alloy-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control-pill}"
    padding: "1rem 1.5rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.alloy-light}"
    rounded: "{rounded.control-pill}"
    padding: "0.65rem 1rem"
  button-outline-hover:
    backgroundColor: "{colors.alloy-light}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control-pill}"
    padding: "0.65rem 1rem"
---

# Design System: Forge

## Overview

**Creative North Star: "Calibrated Night Instrument"**

Forge treats one compact keyboard as a piece of hi-fi instrumentation under a single warm lamp. The interface stays quiet so the aluminum case, dished keycaps, switch assembly, and keystroke trace can carry every claim. Gamer RGB, cream-and-serif marketing, and generic gadget decoration are outside this world. Local open-licensed object studies supply photographic detail without leaving the scene.

Full-bleed chapters alternate night charcoal, brushed alloy, and signal ochre. Archivo Variable supplies heavy, compressed display lettering; Public Sans Variable keeps reading copy, controls, and data labels direct. Locally hosted photography carries the board, case, and keycap; local SVG geometry carries the switch and waveform. Material gradients and soft shadows stay contained inside the depicted objects.

Desktop compositions pair concise copy with oversized product drawings. On smaller screens those drawings deliberately crop rather than becoming thumbnails. Motion is limited to the scroll-completed switch and the drawn waveform; controls remain solid, fully rounded pills with immediate color-state changes.

**Key Characteristics:**
- One representative product study is the only imagery.
- Night-charcoal, brushed-alloy, and signal-ochre fields alternate as material chapters.
- Heavy, tightly tracked Archivo display contrasts with plain Public Sans reading text.
- Oversized photographs and geometric SVGs, intentional cropping, and object-local shadows carry depth.
- Pill controls, hairline data grids, and two authored motion moments keep the interface quiet.

## Colors

The palette behaves like three physical materials under lamplight: near-black enamel, neutral brushed alloy, and a single warm signal-ochre accent.

### Primary
- **Signal Ochre** (`signal`): The keycap and preorder chapter fields, two keyboard accent keys, switch stem, waveform, selection color, scrollbar accent, and light-button hover. It works at both field and instrument-detail scale.
- **Ochre Ink** (`signal-ink`): Reading copy and footer detail on signal-ochre fields; its brown cast keeps text tied to the lamp rather than neutral gray.

### Neutral
- **Night Charcoal** (`night`): The hero, switch, comparison, and page canvas; also the dark prototype-action fill.
- **Raised Night Charcoal** (`night-raised`): A subtle tonal shift for the sound chapter, not a card or glass layer.
- **Brushed Alloy** (`alloy`): The unibody and specification chapter fields.
- **Lamp Alloy** (`alloy-light`): Primary text on night, light-action fills, and hover fills for dark and outlined actions.
- **Instrument Ink** (`ink`): Headlines and primary text on alloy and signal fields, plus text on light actions.
- **Muted Alloy Ink** (`muted-on-alloy`): Supporting copy on brushed-alloy fields.
- **Night Mist** (`muted-on-night`): Supporting copy and secondary information on night fields.

**The Material Field Rule.** Use night, alloy, or signal as whole chapter surfaces; pair each with its established foreground and muted text rather than introducing translucent card layers.

**The Signal Ink Rule.** On every signal-ochre field, switch headlines, body copy, control hover text, and footer detail to dark ink; never place light body copy on ochre.

## Typography

**Display Font:** Archivo Variable (with a generic sans-serif fallback)
**Body Font:** Public Sans Variable (with a generic sans-serif fallback)
**Label/Mono Font:** Public Sans Variable; no monospace voice is used

**Character:** Archivo is dense, forceful, and slightly compressed, like lettering on calibrated equipment. Public Sans is unmannered and highly legible, leaving the product geometry to supply the technical character.

### Hierarchy
- **Display** (780 weight, fluid 3.6–6rem, 0.91 line-height): The hero promise, held to a narrow nine-character measure with tight negative tracking.
- **Headline** (780 weight, fluid 2.75–5.75rem, 0.96 line-height): One short claim per chapter, usually constrained to roughly eleven characters; the preorder uses the same voice at a slightly larger minimum.
- **Title** (bold, fluid 2–3.75rem): Forge and Forge S model names, separated from chapter headlines by scale and weight.
- **Body** (400 weight, fluid 1–1.15rem, 1.65 line-height): Materially specific reading copy, generally limited to 62 characters and shortened further on mobile.
- **Label** (700 weight, 0.78rem, 0.08em tracking, uppercase): Specification and model attribute names; this is a data-label role, not a heading eyebrow.

**The Two-Voice Rule.** Archivo Variable carries display headings, the wordmark, model names, specification values, and keyboard lettering; Public Sans Variable carries prose, controls, and data labels.

**The Compressed Display Rule.** Keep major headlines short, heavy, tightly tracked, and tightly leaded; do not introduce light, wide, serif, or monospace display treatments.

## Layout

The page is a linear sequence of full-width material chapters with a fluid page gutter and generous vertical space. Hero, unibody, keycap, switch, and sound use viewport-scale staging; specifications, comparison, and preorder retain the same expansive rhythm without becoming card layouts. Reading copy stays narrow while product drawings are allowed to exceed their grid column.

At the 900px breakpoint, unibody, keycap, and specifications become single-column compositions, and the sound heading and copy stack. The switch retains a compact two-column stage until 620px. At 620px, the switch, specifications, model comparison, action rows, and footer stack; the hero gains a minimum height and the keyboard grows beyond the viewport for an intentional close crop. The canvas supports a 320px minimum width and clips horizontal illustration overflow.

The switch is the one sticky chapter: a viewport-height stage persists while a single scroll-progress value aligns housing, spring, and stem. All other chapters use normal document flow.

## Elevation & Depth

There is no reusable UI-card elevation scale. Depth belongs to the object renderings: broad, soft drop shadows ground the keyboard and macro illustrations, while gradients describe aluminum, brass, keycap dishes, and switch materials. The raised-night sound field supplies tonal separation without a shadow.

Buttons and data containers remain flat. Material-sample rectangles may cast their own soft shadow, but the surrounding model entries use only a top rule and open space.

**The Illustration-Local Depth Rule.** Keep shadows and material gradients inside product or material renderings; do not spread them onto buttons, copy blocks, navigation, or generic containers.

## Shapes

Actions share a fully rounded pill silhouette and change color without changing shape. The keyboard's repeated keycaps use small, precise corner rounding, while the outer case has a broader manufactured curve. Specification grids, comparison entries, waveform rules, and material samples stay rectilinear and open, with thin rules replacing enclosing cards.

Product geometry is crisp and authored rather than sketch-like. Cropping is part of the composition, especially for the keyboard, unibody edge, and keycap macro on narrow screens.

## Components

### Buttons
- **Shape:** Fully rounded pills (999px), with no border and no shape change between states.
- **Light:** Lamp-alloy fill with instrument-ink text; the compact navigation action uses tighter padding and shifts to signal ochre on hover.
- **Dark:** Night fill with lamp-alloy text; the larger prototype action swaps to a lamp-alloy fill and ink text on hover.
- **Outline:** Transparent replay action with lamp-alloy text and an inset hairline; hover fills it with lamp alloy and switches text to ink.
- **Focus:** Interactive elements use a 3px signal-ochre outline with a 5px offset; the prototype preorder action overrides the ring to night so it remains visible on ochre.
- **Motion:** Background and foreground colors transition over 160ms with ease-out timing; reduced-motion mode effectively removes the transition.

### Navigation
The navigation floats over the hero with a thin alloy-tinted bottom rule, an Archivo wordmark, and one compact light pill action. It does not become a separate opaque bar or acquire additional links elsewhere in the page.

### Product Photography and Illustrations
The keyboard, unibody edge, and keycap macro are responsive, locally hosted WebP photographs with accessible representative-object descriptions. The board and case come from Thomas Vogt's CC BY-SA 2.0 object study; the keycap comes from Joseph L Ridgway II's CC BY-SA 3.0 macro. Cropping, background masking, desaturation, and color grading are disclosed in the footer, and adaptations retain their source licenses. The switch and waveform remain local SVG drawings. Perspective, oversized sizing, controlled cropping, and object-local shadows make the studies the visual subjects; no image is hotlinked and no third-party brand name appears.

### Switch Assembly
A sticky technical diagram assembles housing, spring, and stem from one scroll clock. The parts translate, the spring scales, and only the mechanism groups gain opacity; the part labels remain fully opaque. Reduced-motion mode presents the completed assembly immediately and removes scroll and resize listeners.

### Waveform
The sound stage is an open strip bounded by horizontal hairlines. One signal-ochre trace draws over 1700ms with an exponential ease-out after a 120ms delay when the chapter enters view; the replay action redraws it on demand. Reduced-motion mode shows the complete trace immediately. The synthetic label remains visible and no audio plays.

### Specification Grid
A two-column definition grid sits directly on the alloy field with thin horizontal separators and a central vertical rule. Uppercase Public Sans labels pair with larger Archivo values. At 620px it becomes one column, removes the vertical rule, and tightens the value spacing. Illustrative values remain explicitly labeled as synthetic.

### Model Comparison
Forge and Forge S appear as two open entries, not enclosed cards. Each has a top rule, Archivo model name, brushed-material sample, and a compact definition list. The pair stacks on mobile; aluminum and brass gradients remain material evidence rather than interface decoration.

### Prototype Action
The preorder close is a signal-ochre field with a dark pill action and local status output. Its copy and resulting state explicitly say that nothing was reserved, submitted, or charged.

## Do's and Don'ts

### Do:
- **Do** use night, alloy, and signal as full-bleed chapters with their established foreground pairings.
- **Do** keep Archivo headlines short, heavy, tightly tracked, and balanced.
- **Do** let product photographs and SVGs exceed their columns and crop deliberately on small screens.
- **Do** preserve the 3px signal-ochre focus outline and 5px offset, including the night ring on the prototype preorder action.
- **Do** keep the switch complete and the waveform fully drawn when reduced motion is requested.
- **Do** label specifications, sound, and prototype actions as synthetic or nontransactional.

### Don't:
- **Don't** introduce gamer RGB, hotlinked or branded photography, gradient text, or additional accent colors.
- **Don't** place light body copy on alloy or signal-ochre fields.
- **Don't** use material gradients or soft shadows as decoration on ordinary UI containers.
- **Don't** wrap specifications, model entries, or the waveform in generic cards.
- **Don't** add kickers or eyebrows above the chapter headlines.
- **Don't** turn the switch assembly or waveform into ambient looping motion.
