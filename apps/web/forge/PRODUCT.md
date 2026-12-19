# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who care how a physical object is made and who are evaluating a fictional compact mechanical keyboard through a portfolio product page.

## Product Purpose

Forge is a fictional 60% mechanical keyboard presented through a single persuasive product page. The page should make its construction, switch, and keystroke sound intelligible at a glance. Success is that a visitor can describe Forge after one viewport as small, aluminum, built around a switch they can inspect, and a sound they can see.

## Positioning

Forge is presented as one compact aluminum object whose material, keycap, switch assembly, and sound can all be examined directly. Its one-piece aluminum case and the contrast between Forge's linear feel and Forge S's tactile feel are the meaningful product differences.

## Operating Context

The scene is one board on a desk, under one lamp, at night. The visitor moves through a linear product story: hero, unibody, keycap macro, switch cross-section, sound, synthetic specifications, comparison, and prototype preorder close.

## Capabilities and Constraints

- Single-page, front-end-only portfolio experience; no backend, accounts, checkout, payments, real preorder, or second route.
- The preorder controls are explicitly nonfunctional prototype controls and must not imply a real transaction.
- Forge: 60% layout, one-piece aluminum case, aluminum plate, linear switch, USB-C.
- Forge S: brass plate and tactile switch.
- Specifications may look plausible but must be labeled synthetic. Do not invent battery life, awards, customers, testimonials, prices, or performance claims.
- Use locally hosted, open-licensed representative object studies for the board, case, and keycap macro. Do not hotlink images or show third-party brand names. Credit creators, link licenses, note adaptations, and retain the required share-alike licenses. Keep the switch assembly and waveform as locally authored SVG drawings.
- No audio autoplay. One keystroke may be represented by a drawn waveform.
- Match the existing Orbit and Zenith Vite React application shell; development port 4202.

## Brand Commitments

- Name: Forge. Comparison model: Forge S.
- Voice: concise, materially specific, confident, and free of hype.
- Binding scene: one board, one lamp, night.
- Exclude gamer RGB, cream-and-serif marketing conventions, and the display faces banned by the brief.
- The product is the only picture.

## Evidence on Hand

The complete product and surface brief is `docs/superpowers/plans/2026-12-19-forge-landing.md`. Forge is fictional. All specifications and demonstrations on the page are synthetic; there is no real customer, commercial, manufacturing, or performance evidence.

## Product Principles

1. Make construction visible rather than claiming quality.
2. Give each screen one claim and let the object carry the story.
3. Distinguish models through material and feel, never pricing.
4. Treat the page as a prototype and never simulate commerce.
5. Preserve a quiet, focused nighttime scene without decorative gaming effects.

## Assumptions

- **Assumed:** A compact, nonfunctional React/Vite page is sufficient because the existing workspace supplies the required stack and the brief prohibits backend work.
- **Assumed:** Specific switch names, detailed dimensions, keycap material, wireless support, and prices remain undecided and will not be invented.
- **Assumed:** The synthetic specification grid may include a plausible plate, weight, and switch-option labels because the brief explicitly requests those fields; all values will be identified as synthetic.
- **Assumed:** The preorder action may provide local visual feedback only, with copy that makes clear nothing was submitted.
