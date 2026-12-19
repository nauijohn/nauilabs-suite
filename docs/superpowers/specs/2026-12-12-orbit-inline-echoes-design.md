# Orbit inline echoes: design

Status: approved in conversation (option A, "do it", 2026-12-12). Changes
`2026-12-12-orbit-echoes-design.md`: echoes now show in the Field, under
their launch, as a fixed-size preview.

## Intent

Like Instagram: each launch in the Field shows its best echoes right under
it, so the good replies are visible without opening anything. The user
asked for "inline, similar to Facebook or Instagram", showing "the top
most resonated echoes".

## What changes from the echo design

- Its anti-goal "echoes appearing in the Field" is lifted for a **preview**:
  at most 2 echoes per launch. The full conversation still lives in the side
  panel (desktop) and the launch's page (phones), so a busy thread never
  makes the Field longer than two lines per card.

## Approaches considered

- **A. Instagram (chosen):** the top 2 echoes are always shown. "View all N
  echoes" opens the existing panel, or the page on phones. Each card stays
  the same size, and the panel and page are reused.
- B. Facebook: "View more" expands more echoes inside the card, a few at a
  time. The Field grows with every conversation, and the panel would go.

## Behaviour (decided)

- **Top echoes:** up to 2, ranked by most resonances; ties go to the
  oldest echo, so the order stays stable. Deleted echoes never count.
- **Order on screen:** the preview keeps its order while you look at it.
  Resonating an echo updates its count but doesn't move it; the order is
  fixed again the next time the Field loads.
- **"View all N echoes"** shows only when there are more echoes than the
  preview holds.
- **Inline echo box** on each card: "Add an echo…". The Echo button
  appears once you type; Enter sends. A new echo joins the preview if
  there's room, and the count goes up either way.
- **Resonate** works on a previewed echo. Deleting an echo stays in the
  full thread (its ⋯ menu); the preview drops it and refills when the
  Field next loads.

## API

`Launch` gains `topEchoes: Launch[]` (at most 2; always empty on an echo).
The Field and every single-launch answer (get, create, resonate) fill it, so
a resonate that swaps a launch into the cache never wipes its preview.
The top echoes of a whole Field window come from one query (a window
function over the window's launch ids), not one per card.

## Left to the builder

Exact styling of the preview rows (compact, within the card's glass), the
sizes, and how the inline box looks when focused.
