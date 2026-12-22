# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Prospective NauiLabs clients, and anyone curious about New York. They arrive from a portfolio link, on a laptop or a phone, and give it a minute.

## Product Purpose

Strata shows Manhattan as a 3D model that grows building by building as a timeline is dragged from 1719 to today. Success is that a visitor drags the slider within seconds, understands what they are seeing, and believes it.

## Positioning

Real open data, drawn fast. Every block on screen is a building in New York City's own records: its outline, its recorded year, its roof height. The whole island, 45,034 buildings, moves with one slider.

## Operating Context

One full-window scene with a plate of controls along the bottom: the year, a play button, a chart of buildings per decade with the slider laid over it, and a row of moments to jump to. Pointing at a building shows what the city records about it.

## Capabilities and Constraints

- Frontend only: no backend, accounts or forms. One route.
- The data is packed once by `scripts/pack-city.ts` and committed. Nothing is requested from another site while the app runs.
- It shows buildings that stand today, by the year they were built. It is not the city as it looked in any past year: demolished buildings are not in the data. The page says so under its title, always.
- Recorded years before 2002 are approximate and read "approx.". The animation spreads rounded years over a decade; counts and building details never use those animation years.
- Blocks are outlines pushed up to roof height. No setbacks, spires or roof shapes.
- Without WebGL, or on a device too slow to draw the model, a flat map with the same timeline takes over.
- Every asset that was not written for the app is open-licensed, stored in the repo and credited in `ATTRIBUTION.md`.
- Development port 4206, preview 4306.

## Brand Commitments

- Name: Strata. Creator: NauiLabs.
- Voice: plain, exact, and frank about what the data cannot show.
- The scene is a pale massing model on a survey table. The eras are its only strong colour.
- No invented statistics, testimonials or performance claims.
