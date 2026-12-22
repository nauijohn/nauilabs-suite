---
name: Faultline
description: A distributed system you can break.
colors:
  paper: "#F4F1E8"
  ink: "#172127"
  cobalt: "#2457D6"
  coral: "#E85D3F"
  yellow: "#F2C94C"
  teal: "#2A9D8F"
  white: "#FFFFFF"
typography:
  display:
    fontFamily: '"Archivo Variable", sans-serif'
    fontSize: "3rem"
    fontWeight: 900
    lineHeight: 0.86
    letterSpacing: "-0.04em"
  body:
    fontFamily: '"Atkinson Hyperlegible", sans-serif'
    fontSize: "1rem"
    fontWeight: 400
rounded:
  square: "0"
spacing:
  screen-gutter: "1rem"
  desktop-gutter: "2.5rem"
  control-gap: "0.5rem"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.square}"
    padding: "0.5rem 1rem"
  button-primary-hover:
    backgroundColor: "{colors.cobalt}"
  service-placard:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
  service-placard-selected:
    backgroundColor: "{colors.yellow}"
---

# Design System for Faultline

## Overview

**The Living System Exhibit · Direction `171a2270`**

A public-information exhibit turns a live shop into an experiment. Five cut-paper pictograms show the route a checkout takes. Carts and count labels make traffic visible. A visitor can break a service, see jobs wait or fail, and try a fix while the shop keeps taking orders.

Free play begins with healthy services and live traffic. The queue and completion counters update with the model. The selected inspector and 12-entry event log explain consequences alongside the diagram. The Black Friday slab turns that same system into a timed challenge.

## Colors

Paper is the exhibit field. Ink draws text, dividers, pictograms, and healthy routes. Cobalt anchors the masthead, with white type, and marks ordinary request carts. Yellow identifies the selected placard and inspector and carries the Black Friday slab. Coral dashes mark affected routes. Teal checks mark healthy services, yellow triangles mark degraded services, and coral octagons mark stopped services. Each health mark has a text label.

## Typography

Archivo Variable at weight 900 gives the wordmark, service names, and challenge result their display hierarchy. The wordmark runs from 48px on phones to 76px on desktop. Atkinson Hyperlegible handles control labels, explanations, and timings. Tabular numerals stabilize counters as traffic changes. Both families load from the app's bundled font assets.

## Layout

The masthead and challenge slab span the page. At 1024px and wider, the diagram and event log fill the left side of the exhibit and the inspector sits on the right. Below that, the inspector follows the diagram inline. Below 640px, Gateway, Orders, and Payments share the upper row and Queue and Database occupy the lower row. Challenge actions stay along the bottom edge on phones. Bottom padding and scroll padding leave room for the action bar as visitors scroll and focus controls.

## Elevation & Depth

Flat spot colors and ink rules define the layers. The selected placard has a 4px ink outline, compared with the standard 2px outline. The inspector's two control sections sit directly below its yellow service summary.

## Shapes

Square-cornered placards and controls use straight edges. Gateway is an arch, Orders stacked slips, Payments an authorization seal, Database a cylinder, and Queue three message bars. Angled arrows connect services. Small cart glyphs carry counts when grouped. Dashed carts indicate injected work in a group, and static labels identify the injected count.

## Components

### Topology and inspector

Placards are keyboard-selectable buttons with 44px minimum targets. Each accessible name includes the service and its health. The selected inspector shows live service latency, throughput and queue depth, instance state, and fulfillment lag for Queue. Visitors can crash an instance, slow or flood a service, and restore it. Retries and breakers apply per dependency, the cache serves product reads, and replicas add service capacity. Focus or hover on a mitigation highlights the route in place. Visible descriptions explain unavailable actions.

### Traffic rendering

The controller advances one simulation clock. Pause and hidden-tab suspension freeze that clock. The canvas draws groups from each visible snapshot with a budget of 96 glyphs and a device-pixel-ratio backing buffer. Offscreen drawing stops. Reduced motion and unavailable canvas use static SVG marks and readable counts. A model error keeps the last valid view and offers a reset.

### Challenge and sharing

The 90-second Black Friday run publishes its traffic waves and names the two incidents. Payments slows at 00:25 and Queue goes down at 00:55. Both are recoverable through the service inspector. Completion contributes up to 70 points, successful-checkout p95 latency up to 20, and time-weighted mitigation efficiency up to 10. The result shows the individual contributions and the fixed seed, `black-friday-v1`, and scenario version `1`.

Share result uses the browser share sheet when available, with clipboard and selectable text fallbacks. The canonical link carries the scenario, seed, and version. The score and checkout counts live in the share text.

## Do's and Don'ts

- Pair each health color with its shape and label. Keep route previews and numerical readouts in place as their values change.
- Use the simulation clock for timestamps, challenge progress, and request drawing. Preserve the static flow and service controls when movement is disabled.

## Verification

- Nx affected lint, test, build, and typecheck passed across 14 projects with the Nx cache disabled. Faultline passed 67 tests. The backend passed 174 tests and typecheck on a separate run.
- Chromium completed real-time Black Friday runs on desktop at 1440 × 900 and on phone at 390 × 844. Both scored 99/100 after recovery from the scheduled incidents. Browser checks covered keyboard selection, pause, offscreen drawing, reduced motion, unavailable canvas, and selectable sharing.
- The final layout was checked at widths of 320, 390, 640, 768, 1024, and 1440 pixels. The plaques cleared each other, and mitigation hover kept its control in place. Production preview verified break and recovery, challenge results, bundled font requests, and the direction comment.
- The Impeccable detector reported zero findings. The finish review requested fixes for a breaker discarding waiting work, shifting controls during hover, flood attribution, and rounding near-perfect completion to 100%. The reviewer confirmed all four fixes in the verdict pass.

The exhibit passed the recorded verification in Chromium. Native sharing and clipboard handling were exercised through automated adapter tests.

[Desktop exhibit](.impeccable/desktop.png) · [Phone exhibit](.impeccable/phone.png) · [Black Friday result](.impeccable/result.png)
