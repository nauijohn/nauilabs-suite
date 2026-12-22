# Faultline: a distributed system visitors can break

Date: 2026-12-22
Status: approved in conversation; awaiting written-spec review
Product record: `apps/web/faultline/PRODUCT.md`

## Intent

Faultline is a standalone NauiLabs portfolio app that teaches distributed-systems failure and recovery through direct experimentation. It opens on a synthetic online shop already handling traffic. Visitors select services, crash or degrade them, add mitigations, and watch requests, queues, errors, and recovery emerge from the model.

The first version serves engineers and non-technical portfolio visitors alike. It uses learn-by-doing: a meaningful action is available immediately, short explanations appear in context, and exact technical details remain visible beside them.

## Goals

1. Run a believable browser-only shop simulation with a gateway, orders, payments, a database, and a fulfillment queue.
2. Let visitors crash, slow, or flood services and observe cascading consequences.
3. Support retries, circuit breakers, caching, and additional replicas, including beneficial and harmful outcomes.
4. Explain state transitions beside the selected service without requiring a tutorial.
5. Provide one fixed-seed challenge, **Survive Black Friday**, with a transparent score and shareable local result.
6. Work at desktop and phone sizes with keyboard access, reduced motion, and bounded rendering work.

## Non-goals

- Backend services, accounts, saved systems, or a shared leaderboard.
- A build-your-own topology editor.
- Shared-package changes.
- A 3D scene, WebGL renderer, or shader-driven visualization.
- Real payment processing or claims about a production system.
- Independently verified or persisted challenge results.

## Chosen approach

### Visual direction: The Living System Exhibit

The interface is a public-information exhibit built from flat spot colour, cut-paper-style service pictograms, repeated cart glyphs, and large typographic challenge slabs. The diagram is the product, not an illustration inside a dashboard.

The selected palette roles are:

- Paper `#F4F1E8` for the main exhibit field.
- Ink `#172127` for text, outlines, and structural marks.
- Cobalt `#2457D6` for the masthead and major identity fields.
- Coral `#E85D3F` for failures, always paired with an icon and label.
- Yellow `#F2C94C` for selection and focus-adjacent emphasis.
- Teal `#2A9D8F` for healthy states, always paired with text or an icon.

Archivo supplies heavy display lettering. Atkinson Hyperlegible handles controls, values, and explanations. Fonts are bundled locally with the app.

The chosen direction incorporates these disciplines from the reviewed alternatives:

- Challenge states and final scores use full-width typographic slabs rather than floating cards.
- Failure propagation crosses affected routes and pictograms as one visible, labeled transition.
- One simulation clock drives traffic, timers, readouts, and the event log.
- The selected explanation remains visually still while ambient traffic continues.
- Hovering or keyboard-focusing a mitigation highlights its affected route before application.

The industrial mimic-panel console remains the approved alternate direction if this exhibit proves unable to carry the interaction. The conventional observability dashboard and card-based consumer layout are not part of the selected design.

### Technical approach: deterministic model, adaptive 2D rendering

A pure TypeScript discrete-event engine owns all system behavior. React reads immutable snapshots and dispatches timestamped actions. Accessible HTML/SVG draws service plaques and connections; canvas draws moving request glyphs. Dense traffic is aggregated into counted glyph groups so visual complexity stays bounded.

No simulation decision lives in React, canvas, animation callbacks, or CSS. Given the same scenario version, seed, and ordered actions, the engine produces the same result regardless of rendering frame rate.

## Experience and layout

### First viewport

- A cobalt masthead contains the Faultline wordmark, “A distributed system you can break,” overall health, and pause/reset controls.
- The central exhibit contains the complete shop topology and live request flow.
- A selected-service inspector shows health, throughput, queue depth, latency, instance state, fault controls, and applicable mitigations.
- A compact event log records faults, recoveries, breaker transitions, mitigation changes, and challenge events.
- A full-width **Survive Black Friday** slab shows challenge state, elapsed time, completion rate, and the start or result action.

Free play starts automatically with a healthy shop and ordinary traffic. A short invitation reads “Select a service. Break something.” It disappears after the first selection and does not block interaction.

### Selection and controls

Clicking, tapping, or pressing Enter on a focused service selects it and updates the inspector. The selected plaque receives a yellow field and a strong outline.

The inspector has two visible sections:

- **Break it:** crash an instance, slow the service, inject a flood, or restore the affected state.
- **Add a fix:** configure retries or a circuit breaker on an applicable dependency, add a cache, or add one replica.

Controls that do not apply are disabled with a visible reason. Active mitigations can be removed. Reset restores the initial free-play state; starting or retrying the challenge resets to the challenge's exact initial state.

### Event feedback

Each user action produces a concise causal explanation, such as “Payments stopped. Orders are waiting, and their deadlines are still running.” The event log retains the latest significant transitions and uses simulation timestamps. Routine per-request events do not enter the visible log or screen-reader live region.

### Phone layout

Below the desktop breakpoint, the complete topology reflows into a compact two-row diagram without horizontal page scrolling. The inspector follows the diagram inline. The challenge bar remains sticky at the bottom, and interactive targets are at least 44px in both dimensions. Information is not hidden behind hover-only behavior.

## Simulation model

### Time and event ordering

- Simulation time is integer milliseconds from the start of the run.
- A priority queue orders events by timestamp and then a monotonically increasing sequence number.
- A seeded pseudo-random generator supplies arrival intervals, service-time variation, cache keys, and jitter. Its implementation and scenario configuration are versioned.
- User actions are applied at the next simulation timestamp and receive a deterministic sequence number.
- Rendering requests snapshots at animation-frame opportunities. Advancing zero, one, or many events never depends on how many frames were drawn.
- Pause stops both simulation time and drawing updates. Returning from a hidden tab resumes from the stored simulation time without a wall-clock catch-up spiral.

All rates, capacities, latencies, timeouts, and challenge constants live in a versioned configuration module. A scoring-relevant configuration change requires a new scenario version.

### Request lifecycle

A synthetic checkout proceeds through these stages:

1. The gateway accepts the request and forwards it to Orders.
2. Orders reads the product record from the Database. This read is cache-eligible.
3. Orders calls Payments for an authorization.
4. Payments writes the authorization record to the Database. This write is never cached.
5. Orders publishes a durable fulfillment message to the Queue.
6. The Queue worker processes the message. The checkout is successful only after durable enqueue and the other required stages complete; fulfillment lag remains visible separately.

Payment capture and money movement are outside the model. A failed checkout never represents a real charge. Every attempt retains the original request id and idempotency key so retries cannot create additional logical orders or authorizations.

Each request tracks:

- Stable id and idempotency key.
- Arrival timestamp and overall deadline.
- Current stage and dependency.
- Attempt count and per-attempt timeout.
- Queue entry and service start timestamps.
- Success, failure, or abandonment state and a machine-readable reason.
- Total latency and the path of attempted stages.

### Services and queues

Every service has configured base latency, concurrent capacity, finite waiting capacity, health, and one or two instances. A crashed instance has zero capacity. Slowness increases service time and therefore occupies capacity longer. A full waiting queue rejects new work; expired queued work is abandoned rather than executed.

The Queue also exposes worker backlog and fulfillment lag. Backpressure and dropped work are model outcomes, not scripted visual states.

### Traffic

A seeded arrival process creates ordinary checkout traffic. Flood mode adds a second arrival stream targeted at the selected service until removed. Black Friday changes the offered-load schedule while preserving the same request and service rules.

The simulation may track more requests than it draws. The renderer aggregates by edge and state after reaching its visible-glyph budget.

## Faults and mitigations

### Faults

- **Crash instance:** one selected instance stops accepting or processing work. Without a replica this is a full service outage; with a replica the surviving instance continues at its own capacity.
- **Slow service:** applies a configured latency multiplier to the selected service until restored.
- **Flood service:** adds competing work to the selected service until stopped.
- **Restore:** returns crashed or degraded state to normal and removes the corresponding injected traffic stream. In-flight work follows the same timeouts and queue rules during recovery.

### Retries

Retries are configured on a caller-to-dependency edge. A transient failure or attempt timeout can schedule at most two additional attempts with exponential backoff and seeded jitter. The original overall deadline still applies. All attempts use one idempotency key.

Retries can recover isolated failures. Under saturation they increase offered load and can create a retry storm without special-case scoring or animation logic.

### Circuit breaker

A breaker is configured on one dependency edge and has closed, open, and half-open states.

- Closed tracks a rolling ten-call window. After at least five observed calls, a failure rate of 50% or more opens the breaker.
- Open rejects new calls immediately for a configured cooldown, preventing them from reaching the dependency.
- Half-open admits one probe after cooldown. Success closes the breaker; failure reopens it.

Opening a breaker trades dependency protection for immediate upstream failures. It does not manufacture successful requests.

### Cache

The cache sits on the Orders-to-Database product-read path. A static catalog and versioned cache key make hits deterministic for a given request sequence. Hits skip the database read; payment writes always reach the database. Adding or removing the cache changes behavior through request paths and timing only.

### Replica

Adding a replica creates one additional instance of the selected service and its configured capacity. Work is assigned to a healthy available instance using deterministic least-loaded selection with stable tie-breaking. Crashing one instance leaves the other available. A replica cannot fix a bottleneck elsewhere in the path.

## Challenge and scoring

### Survive Black Friday

The challenge lasts 90 simulated seconds and uses scenario version `1` with the fixed seed `black-friday-v1`.

- Offered traffic begins at the ordinary baseline and rises in published waves to the Black Friday peak.
- At 00:25, Payments enters its degraded-latency state.
- At 00:55, the Queue suffers a full outage.
- The challenge timeline names these incidents before the run and announces them when they occur.
- Incidents persist until the visitor restores the service. Traffic, capacity, and mitigation rules remain unchanged.
- Visitors may add, remove, or restore faults and mitigations throughout the run.

The same seed and scenario version define comparable offered traffic and incidents. User action timing remains part of the result.

### Score

The score is an integer from 0 to 100:

```text
completion = successfulCheckouts / admittedCheckouts
latency    = clamp((2000 - p95SuccessfulLatencyMs) / 1200, 0, 1)
efficiency = 1 - min(averageMitigationCost / 60, 1)
score      = round(70 * completion + 20 * latency + 10 * efficiency)
```

If there are no admitted checkouts, the completion component is zero; if there are no successful checkouts, the latency component is zero. `admittedCheckouts` includes every checkout that enters the gateway lifecycle, including requests later rejected by a full gateway queue or failed downstream. Separate flood-injected work is excluded from this denominator. Percentile calculation uses the nearest-rank method over successful request latencies.

Mitigation cost is integrated over simulated active time, not sampled at the end:

- Additional replica: 20 per service.
- Cache: 12.
- Circuit breaker: 4 per configured edge.
- Retries: 2 per configured edge.

`averageMitigationCost` is total mitigation-cost milliseconds divided by challenge duration. Completion remains the dominant component, but enabling every mitigation is not optimal.

The result shows the total, all three components, successful and admitted checkouts, p95 latency, mitigation usage, seed, and scenario version.

### Sharing

**Share result** creates a plain-text summary containing the score, completion rate, p95 latency, seed, and scenario version. It uses `navigator.share` when available and otherwise copies the summary with the Clipboard API.

The share includes a local-app URL with `challenge=black-friday`, `seed=black-friday-v1`, and `v=1`; it does not embed a claimed score in the URL. If sharing and clipboard access are unavailable, the summary appears in a selectable text field. No result leaves the browser without the visitor's share action.

## Application structure

Faultline lives at `apps/web/faultline`, package name `@nauilabs/faultline`. Development uses port `4211`; preview uses `4311`.

```text
apps/web/faultline/
  src/
    app/                    application shell and composition
    components/             diagram, inspector, log, challenge, and result UI
    hooks/                  React adapter for the simulation controller
    simulation/             pure model, event queue, PRNG, faults, and snapshots
    challenge/              scenario schedule, scoring, and share formatting
    styles.css              sole Tailwind import and Faultline theme-token entry
```

The single-screen app uses React and Vite without a router. Controls use existing `@nauilabs/ui` primitives where applicable. Styling uses Tailwind v4 classes and app-scoped theme tokens, matching the existing standalone-app pattern; there are no component stylesheets, CSS modules, or inline style objects. Service pictograms are local SVG components.

The pure simulation and challenge modules import no React, DOM, canvas, storage, or browser-share APIs. Browser adapters live at the application edge.

Expected root-file changes are limited to the workspace TypeScript reference and lockfile needed to register the app and its local dependencies.

## Accessibility and motion

- Every service is keyboard reachable and has an accessible name containing its health.
- Faults and fixes use semantic buttons with visible focus and disabled explanations.
- Status always combines colour with a label and shape or icon.
- Screen-reader announcements cover user actions and challenge transitions, not traffic ticks.
- Reduced-motion mode replaces traveling glyphs and propagation motion with static counts and immediate state changes.
- Pausing freezes simulation and animation together.
- Text, controls, and the full topology remain available at 320px width.
- Canvas is supplementary; service controls and exact values remain in accessible HTML.

## Performance and failure handling

- Canvas drawing has a fixed visible-glyph budget and aggregates overflow into labeled groups.
- Simulation events and rendering are decoupled; a slow frame cannot change outcomes.
- Hidden-tab resume does not process elapsed wall time as a burst.
- Off-screen request animation stops while controls and snapshots remain usable.
- If canvas context creation fails, static SVG glyphs and aggregate counts replace the canvas layer.
- Invalid challenge query parameters fall back to the canonical challenge and are replaced in the visible share summary.
- A model invariant failure stops the run, preserves the last valid snapshot, and offers a full reset instead of presenting a partial score.

## Testing and verification

Unit tests use Vitest and live beside the pure modules in `__tests__` directories. They cover:

- Same seed and actions produce identical snapshots and scores.
- Event timestamp and sequence tie-breaking.
- Capacity, finite queues, expiration, and backpressure.
- Retry limits, backoff, idempotency, and load amplification.
- Breaker closed, open, half-open, recovery, and failure transitions.
- Cache hits skipping only eligible database reads.
- Replica load distribution and single-instance failure.
- Challenge incident timing and duration.
- Score bounds, percentile and zero-success behavior, and time-weighted cost.
- Share text and canonical query handling.

Component tests cover keyboard service selection, the break/fix flow, disabled-control reasons, challenge results, and the clipboard-unavailable fallback.

The affected Nx test, typecheck, lint, and production-build targets must pass. Browser verification exercises a real free-play failure and recovery plus a complete scored challenge at desktop and phone sizes, with keyboard-only operation and reduced motion. Rendering checks include dense traffic aggregation and the no-canvas fallback.

## Delivery

Work stays on `feat/faultline` in its isolated worktree. The design spec and product record are committed before implementation planning. Implementation will follow a written plan, and the completed app will be delivered through a pull request into `dev`, assigned to `@nauijohn`, with verification results stated in the pull-request body.
