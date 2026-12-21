---
name: Beacon
description: A fulfillment workspace for tracing delays to their order records.
colors:
  chart-navy: '#15283c'
  chart-text: '#edf4fc'
  chart-caption: '#b3c7db'
  volume-blue: '#86abd1'
  delay-amber: '#ffd083'
  delay-ink: '#78460c'
  delay-paper: '#fff2dc'
  focus-blue: '#24729d'
  workspace: '#f7f6f2'
  rail-paper: '#fdfcf7'
  panel-paper: '#fffefa'
  divider: '#e3e1d8'
  ink: '#192739'
  muted-ink: '#536274'
  selected-blue: '#e8eef3'
  action-white: '#ffffff'
  action-hover: '#254666'
typography:
  headline:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '2.65rem'
    fontWeight: 720
    lineHeight: 1.08
    letterSpacing: '-0.037em'
  title:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '1.23rem'
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  metric:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '2rem'
    lineHeight: 1.1
    letterSpacing: '-0.034em'
  body:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '0.97rem'
    lineHeight: 1.5
  control:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '0.85rem'
    fontWeight: 620
  label:
    fontFamily: 'Source Sans 3 Variable, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 660
rounded:
  badge: '5px'
  filter: '6px'
  field: '7px'
  control: '8px'
  surface: '14px'
spacing:
  control-gap: '8px'
  compact-gutter: '15px'
  report-gap: '17px'
  medium-gutter: '23px'
  wide-gutter: '38px'
components:
  button-primary:
    backgroundColor: '{colors.chart-navy}'
    textColor: '{colors.action-white}'
    typography: '{typography.control}'
    rounded: '{rounded.control}'
    padding: '8px 13px'
  button-primary-hover:
    backgroundColor: '{colors.action-hover}'
    textColor: '{colors.action-white}'
  nav-current:
    backgroundColor: '{colors.selected-blue}'
    textColor: '{colors.chart-navy}'
    rounded: '{rounded.control}'
    padding: '9px 11px'
  search-field:
    textColor: '{colors.ink}'
    rounded: '{rounded.field}'
    padding: '8px 10px'
  status-delayed:
    backgroundColor: '{colors.delay-paper}'
    textColor: '{colors.delay-ink}'
    typography: '{typography.label}'
    rounded: '{rounded.badge}'
    padding: '4px 6px'
  filter-selected:
    backgroundColor: '{colors.selected-blue}'
    textColor: '{colors.chart-navy}'
    rounded: '{rounded.filter}'
    padding: '4px 9px'
  chart-panel:
    backgroundColor: '{colors.chart-navy}'
    textColor: '{colors.chart-text}'
    rounded: '{rounded.surface}'
    padding: '20px 23px 16px'
  queue-panel:
    backgroundColor: '{colors.panel-paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.surface}'
---

# Design System: Beacon

## Overview

**Creative North Star: "Shift board"**

Beacon feels like a dispatch board midway through a shift. A deep navy chart shows when the workload changed. The warm white workspace gives order rows and labels room to read, while amber calls out delays across the chart, the queue, and the ledger.

The same order can be reached from a delay row or the ledger. Keep that path visible as the layout changes and preserve enough context to see why the order was flagged.

**Key Characteristics**

- A deep navy chart within a warm white workspace
- Amber delay marks paired with labels or durations
- Compact, ruled tables with tabular numerals

## Colors

### Primary

- **Chart navy** anchors the chart and the import button. Use pale chart text and captions within the dark panel.
- **Volume blue** shows ordinary order volume. The selected blue fill marks the current navigation item and selected filters on light surfaces.

### Secondary

- **Delay amber** identifies the delayed portion of each volume bar. Soft amber paper and dark amber ink carry the same signal into the delay metric, queue icon, late durations, and delayed status labels.

### Neutral

- **Warm white surfaces** step from the workspace background to the lighter navigation and panels. Thin warm dividers separate regions, table rows, and metric cells.
- **Ink and muted ink** distinguish order values and headings from helper text, column labels, and secondary details.

## Typography

Source Sans 3 Variable handles the full interface. The tightly tracked overview heading establishes the page, while compact panel titles leave room for descriptive chart and table labels. Metric totals, chart axes, and table values use tabular numerals. The overview heading scales to `2.15rem` and metric totals to `1.75rem` on compact screens.

## Layout

On wide screens, a sticky rail sits beside a workspace capped at `1510px`. A four-cell metric strip runs above the chart and delay queue. The reporting grid gives the chart `2.15fr` against the queue's `1fr`, with a `258px` queue minimum. The ledger spans the workspace below.

- At `1150px`, the rail narrows from `212px` to `170px` and workspace gutters reduce to `23px`.
- At `920px`, navigation moves into a horizontal header.
- At `680px`, gutters reduce to `15px`, metrics form a two-by-two grid, and the queue follows the chart vertically. The ledger retains order ID, customer, and status. Order details carry the remaining fields.

## Elevation & Depth

Paper tones and one-pixel dividers define the resting surfaces. A translucent navy backdrop gives the centered import dialog and the right-side order drawer separation from the workspace. The drawer enters over `180ms` with `ease-out` and respects reduced-motion preferences.

## Shapes

Panels and dialogs use softly rounded corners. Controls and status labels have tighter corners. Bars have rounded top corners and a common baseline. Status labels combine a small dot with readable text.

## Components

- **Actions and navigation.** The navy import button has a `42px` minimum height and a lighter navy hover state. Text-led navigation uses a pale blue current state. Pagination and close controls use `34px` square outlined buttons.
- **Search and filters.** Search shows an outlined field with a leading icon. The border changes to focus blue while the field is active. Status filters wrap when space is limited. A selected day appears as a removable filter.
- **Chart.** Seven columns share a grid and a visible volume/delay legend. An amber segment shows delayed orders within the blue total. Hover, keyboard focus, or selection reveals the total. Selecting a day filters the ledger. The chart uses a pale amber focus outline.
- **Delay queue and ledger.** Queue items pair an order ID with customer context and a compact lateness badge. Opening an order from either surface opens the same right-side drawer. Ledger statuses use a dot and text, with blue for active orders, amber for delayed orders, and green for delivered orders.

## Do's and Don'ts

- **Do** pair delay color with a text label, count, or duration.
- **Do** keep chart days, queue records, and order IDs keyboard reachable.
