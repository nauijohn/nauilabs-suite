# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Prospective NauiLabs clients and design-engineers evaluating the studio's ability to combine expressive real-time graphics with disciplined, accessible product design.

## Product Purpose

Nacre is a fictional real-time surface engine presented as a single-page NauiLabs portfolio demonstration. It should make the browser itself feel like a responsive material medium while retaining the hierarchy and legibility of a premium product site. Success is a memorable first viewport followed by an intelligible explanation of each surface and the craft behind it.

## Positioning

Every material is computed live with WebGL2 and custom GLSL. Pointer input changes silk tension, thin-film light, glass refraction, type displacement, and photographic plates directly; the experience uses no video or prerecorded animation.

## Operating Context

A visitor explores a linear editorial landing page at night: an interactive hero, a rendered-not-recorded claim, four surface chapters, four source plates, a craft explanation, and a compact close. All content and assets ship with the frontend.

## Capabilities and Constraints

- Single-page, frontend-only portfolio experience with one route and no backend, accounts, forms, payments, or signups.
- Buttons and links are anchors or prototype controls only.
- Nacre is fictional. Its product API, technical presentation, and 60 fps target are synthetic aspirations, not measured claims.
- Four open-licensed local photographic studies are processed as textures. Their creators, sources, licenses, and derivative status remain credited.
- No runtime CDN, font, script, image, analytics, or other external requests.
- Development uses React, Vite, TanStack Router, Tailwind CSS v4, and hand-written WebGL2 on port 4204.

## Brand Commitments

- Name: Nacre. Creator: NauiLabs.
- Voice: quiet, materially specific, precise, and free of hype.
- The scene is an atelier at night: ink, pearl, and champagne.
- Live surfaces provide the colour; interface chrome remains monochrome.
- Do not add testimonials, customer logos, prices, fake statistics, or performance measurements.

## Evidence on Hand

The supplied implementation brief defines all copy and requirements. Four prepared local photographs and their credits are in `src/assets/photos/` and `ATTRIBUTION.md`. There are no customer, commercial, or measured performance claims.

## Product Principles

1. Demonstrate each material directly instead of describing effects without evidence.
2. Keep product copy, reading order, and controls clear above the visual experiment.
3. Treat motion and pointer response as properties of the materials.
4. Preserve local assets, honest fictional-product labeling, and complete attribution.
5. Make constrained devices and reduced-motion preferences first-class rendering states.

## Accessibility & Inclusion

Canvases have accessible names and roles; paragraphs carry the substantive content. All interactions have visible focus treatment, mobile pointer handling, static fallbacks, and reduced-motion behavior. Decorative motion never controls scrolling.
