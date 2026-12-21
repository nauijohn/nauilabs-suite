---
name: Nacre
description: "A real-time surface engine in an atelier at night."
colors:
  void: "#0a0a0e"
  ink-raised: "#121118"
  bone: "#f2eee6"
  muted: "#9b97a6"
  line: "#26242e"
  pearl: "#cfc8f2"
  champagne: "#e6c79c"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(4rem, 8.7vw, 8rem)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3.4rem, 6.5vw, 6.5rem)"
    fontWeight: 400
    lineHeight: 0.93
    letterSpacing: "-0.03em"
  chapter:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3rem, 5.1vw, 5.5rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "clamp(0.98rem, 1.2vw, 1.08rem)"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Geist Mono Variable, monospace"
    fontSize: "0.67rem"
    fontWeight: 450
    lineHeight: 1.5
    letterSpacing: "0.12em"
rounded:
  control: "0.3rem"
  canvas: "0.2rem"
  code: "0.25rem"
spacing:
  page-gutter: "clamp(1.25rem, 4.5vw, 4.75rem)"
  section-major: "clamp(7rem, 12vw, 12rem)"
  chapter-gap: "clamp(8rem, 15vw, 15rem)"
  copy-gap: "2rem"
components:
  action-primary:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.void}"
    border: "1px solid {colors.bone}"
    rounded: "{rounded.control}"
    padding: "0.88rem 1.1rem 0.88rem 1.25rem"
  action-primary-hover:
    backgroundColor: "{colors.champagne}"
    textColor: "{colors.void}"
    border: "1px solid {colors.champagne}"
    rounded: "{rounded.control}"
    padding: "0.88rem 1.1rem 0.88rem 1.25rem"
  text-link:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    rounded: "0"
    padding: "0"
  text-link-hover:
    backgroundColor: "transparent"
    textColor: "{colors.champagne}"
    rounded: "0"
    padding: "0"
---

# Design System: Nacre

## Overview

**Creative North Star: "Atelier at Night"**

Nacre is an editorial instrument for examining living materials. Ink-dark space, fine rules, numbered studies, and quiet mono readouts discipline the page; custom WebGL surfaces provide all iridescent colour. The interface feels precise and nocturnal rather than decorative. Instrument Serif supplies large roman and italic editorial statements, Geist Variable carries prose and controls, and Geist Mono Variable records labels, indices, measurements, and code.

The hero places a draggable silk field behind a left-aligned promise and immediate action. The four surface chapters alternate split and wide compositions so each material earns a different scale. Source plates form a restrained two-column photographic study, craft pairs a synthetic API with true implementation facts, and the close returns to one oversized serif invitation.

## Colors

- **Void** (`#0a0a0e`): The page, hero, navigation, and primary dark field.
- **Ink Raised** (`#121118`): The source-plate chapter and canvas fallback ground.
- **Bone** (`#f2eee6`): Headlines, primary text, and primary-action fill.
- **Muted** (`#9b97a6`): Supporting prose, captions, indices, and metadata.
- **Line** (`#26242e`): Hairlines, canvas boundaries, code boundaries, and separators.
- **Pearl** (`#cfc8f2`): Italic headline emphasis and syntax accents, used sparingly.
- **Champagne** (`#e6c79c`): Selected eyebrows, interaction hints, focus rings, hover states, and numeric code values.

Computed shader colour belongs only to the live materials and photographs. UI chrome remains neutral with restrained pearl or champagne accents.

## Typography

Instrument Serif is light, editorial, and tightly leaded. The hero reaches 8rem on wide screens; chapter and section headlines step down while preserving a narrow measure. Italics mark the responsive or material idea within a statement, never whole paragraphs.

Geist Variable provides highly legible reading copy at roughly 1rem with generous 1.75 line-height. Geist Mono Variable is reserved for technical labels, chapter numbers, captions, code, and compact footer metadata. Uppercase labels use 0.12em tracking.

## Layout

A fluid page gutter and large vertical intervals establish the editorial rhythm. The hero is viewport-height with fixed, hairline navigation. Split chapters pair narrow copy with a large canvas; wide chapters place prose beside the heading above a panoramic canvas. Mobile stacks all chapters, moves the hero copy toward the lower field, and retains large material canvases rather than thumbnails.

The plate grid uses equal-height canvas crops with a small stagger on desktop and a single column on mobile. Craft and close retain open space and rules rather than enclosed cards. All layouts support a 320px minimum width without horizontal scrolling.

## Elevation & Depth

Depth belongs to the computed materials. UI containers are flat, with at most a 1px line boundary. The fixed top bar gains a dark background and backdrop blur only on hover or focus. Canvas and code corners stay between 0.2rem and 0.3rem; controls share the same restrained radius.

## Components

### Navigation

The fixed top bar contains an Instrument Serif wordmark, three compact anchor links, and an underlined exploration action. Its bottom hairline remains visible over the hero. Mobile keeps the wordmark and action while removing the center links.

### Actions and Focus

Primary actions are bone rectangles with a small radius, dark text, and a fine right-arrow drawing. Hover changes the fill to champagne and advances the arrow. Text links use underline and champagne hover. Every interactive element has a 2px champagne focus outline with a 5px offset.

### Live Surfaces

Each canvas has an accessible interaction label, a mono index, a direct manipulation hint, and a technical caption. Procedural silk, interference, dispersion, text displacement, and photographic ripples are distinct GLSL programs. Pointer capture and easing make dragging tactile. Off-screen and hidden-document states pause rendering; reduced-motion mode renders a still while retaining direct pointer updates.

### Source Plates

Local WebP photographs are cover-fitted in the shader. Captions identify the study, creator, and license with source and license links. The full attribution document is available as a bundled local asset.

### Craft

The code sample is a flat dark panel with a mono topline, manually styled syntax, and explicit synthetic-API note. True implementation facts sit opposite in an open definition list separated by hairlines.

## Motion

One consistent scroll reveal uses opacity and a 24px rise with an exponential ease-out. Shader drift and pointer response supply the remaining motion. There is no scroll-jacking. Reduced-motion mode removes reveal transitions, smooth scrolling, and idle shader time while preserving all content.

## Do's and Don'ts

### Do

- Keep interface colour monochrome and let shaders carry the spectrum.
- Pair large serif claims with narrow Geist reading copy and mono measurements.
- Give every material a substantial, genuinely interactive canvas.
- Preserve open space, thin rules, accessible labels, and visible keyboard focus.
- Keep attribution and fictional-product language visible.

### Don't

- Add glass cards, gradient text, neon UI glows, icon grids, pills, testimonials, prices, or fake statistics.
- Use external imagery, CDN fonts, video, or a shader framework.
- Let canvas interactions scroll the page or continue rendering off-screen.
- Hide product copy behind motion or treat reduced motion as a blank fallback.
