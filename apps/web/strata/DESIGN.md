---
name: Strata
description: "Manhattan as a massing model that grows along a timeline."
colors:
  water: "#cdd6d9"
  chalk: "#e9ebe8"
  park: "#cfd9c6"
  plate: "#eef0ed"
  ink: "#1d2a31"
  ink-soft: "#52626b"
  era-before-1850: "#7f2f24"
  era-1850-1899: "#b4532a"
  era-1900-1919: "#d18f3a"
  era-1920-1945: "#d8bd86"
  era-1946-1979: "#9aa79a"
  era-1980-1999: "#5f7886"
  era-2000-today: "#a9c4d4"
  era-unknown: "#b9bbb8"
typography:
  title:
    fontFamily: "Sofia Sans Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "2.6rem"
    fontWeight: 800
    lineHeight: 0.95
  year:
    fontFamily: "Sofia Sans Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "clamp(3.4rem, 6vw, 5.2rem)"
    fontWeight: 800
    lineHeight: 0.82
  label:
    fontFamily: "Sofia Sans Condensed Variable, Arial Narrow, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 400
  body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  control: "2px"
  round: "50%"
---

# Design System: Strata

## Overview

**Creative North Star: "A core sample of a city"**

Strata is a pale model of Manhattan on a survey table, with a legend plate along the bottom edge as a printed geological map has. The model is the one loud thing. Its colours are the eras, banded like rock from oxide red at the bottom to pale steel at the top, and the same colours fill the chart the slider runs over. Everything else is cool chalk and slate ink.

**Key Characteristics**

- A full-window model, with one plate of controls under it
- Era colour as the only strong colour, used identically in the model, the chart and the legend
- A condensed grotesque for names and numbers, as on a survey plate, with tabular figures
- One orchestrated motion: the city growing as the page opens

## Colors

- **Water, chalk, park** are the ground: a cool blue-grey sea, chalk land, sage parks. They stay quiet so the eras read.
- **The seven eras** run oldest to newest: oxide, sienna, ochre, sandstone, shale, slate, steel. Warm is old and cool is new, which survives the common forms of colour blindness better than a single-hue ramp would. A neutral grey marks buildings with no recorded year.
- **Ink and soft ink** carry all text. The plate is chalk, slightly lighter than the land. Ink is also the one colour no era uses, so the building being pointed at, or the one a moment is about, turns ink.
- The colours live in `src/app/palette.ts`, which feeds the stylesheet and the shader. Change them there.

## Typography

Sofia Sans in two widths. The condensed width sets the title, the year, the legend and the axis; the regular width sets sentences. The year is the largest thing on the plate because it is the answer to "where am I on the timeline".

## Layout

- The model takes everything above the plate. Three small plates lie over it and let pointer input through everywhere else: the title, with the sentence that says what the model shows, top left; the moment on show (its picture, one sentence, the picture's credit) under the title; the details of one building top right.
- The plate reads left to right: the year and count, play, then the chart with the slider on the same scale. The slider's handle is a line through the chart at the year. Under it, the moments on the left and the data credit on the right.
- Under 720 px the title becomes a strip across the top, the details and the moment move to the bottom of the model so they never cover the slider, the plate stacks (year and play on one row, the chart below), and the moments scroll sideways.
- The archival pictures are greyscale, so they sit with the slate ink and leave colour to the eras.

## Motion

- On arrival the city grows once from 1800 to today in twenty seconds, then rests. Any input hands control over. With reduced motion it does not run.
- A building rises over the year before its own. A jump of the slider is a quick rise, not a pop.
- A moment flies the camera in 1.6 seconds. With reduced motion it cuts.
- Nothing else moves by itself.

## Voice

Plain sentences that say what the data is. "Buildings standing today, by the year they were built." "year not recorded". "approx." No hype, no exclamation marks.

## Known gaps

- Picking an arbitrary building needs a pointer or a finger. From the keyboard, the timeline, play, the moments (with their buildings' details) and "About the data" all work, but there is no list of buildings to browse.
- The chart's bars use a square-root scale so the first hundred and fifty years are visible. "About the data" says so.
- The flat map is a safety net. It is north-up and opens on the whole island, so on a wide window the island is small until zoomed; it has no picking, though it marks the building a moment is about. Adding `?flat` to the address shows it on a device that would never fall back.
- "Today" has no archival picture: the model is its picture.
