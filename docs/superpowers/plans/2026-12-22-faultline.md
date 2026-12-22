# Faultline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the approved Faultline browser app with a deterministic distributed-system simulation, direct fault and mitigation controls, accessible 2D visualization, and a scored, shareable Black Friday challenge.

**Architecture:** A pure TypeScript discrete-event engine owns request flow, failures, recovery, and metrics. A React controller exposes immutable snapshots through `useSyncExternalStore`; semantic HTML/SVG provides controls and topology while a bounded canvas layer draws request glyphs. Challenge configuration, scoring, and sharing are independent pure modules with browser adapters at the app edge.

**Tech Stack:** Bun 1.4.5, Nx 24.1.0, React 19, TypeScript 6, Vite 8, Vitest 5, Testing Library, Tailwind CSS 4.3.5, `@nauilabs/ui`, local Archivo and Atkinson Hyperlegible fonts.

## Global Constraints

- The app lives at `apps/web/faultline`, package `@nauilabs/faultline`; development port is `4211`, preview port is `4311`.
- The app runs entirely in the browser with no backend and no shared-package changes.
- The visualization is crisp 2D HTML/SVG plus canvas; no WebGL, 3D renderer, router, accounts, persistence, leaderboard, or topology editor.
- Given the same scenario version, seed, and ordered timestamped actions, simulation snapshots and scores are identical regardless of frame rate.
- Every service supports crash, slow, and flood; retries and breakers apply per dependency edge, caching applies to Orders-to-Database reads, and a replica adds one instance to a selected service.
- The selected visual world is **The Living System Exhibit** using paper `#F4F1E8`, ink `#172127`, cobalt `#2457D6`, coral `#E85D3F`, yellow `#F2C94C`, and teal `#2A9D8F`.
- Status always combines colour with a text label and shape or icon. Controls are keyboard accessible, touch targets are at least 44px, and reduced motion replaces traveling glyphs with static counts.
- The challenge lasts 90 simulated seconds, uses scenario version `1` and seed `black-friday-v1`, degrades Payments at 00:25, and outages Queue at 00:55.
- Scoring is `round(70 * completion + 20 * latency + 10 * efficiency)` with the exact formulas and mitigation costs in the approved spec.
- Simulation and challenge modules never import React, DOM, canvas, storage, or browser-share APIs.
- Styling uses one app-level `src/styles.css` for Tailwind and theme tokens, Tailwind classes elsewhere, existing UI primitives for controls, and no component stylesheets or inline style objects.
- All affected Nx test, typecheck, lint, and production-build targets must pass before delivery.
- Work remains on `feat/faultline`; the final pull request targets `dev` and is assigned to `@nauijohn`.

## File Map

- `apps/web/faultline/src/simulation/types.ts`: shared service, edge, action, snapshot, request, event, and metrics contracts.
- `apps/web/faultline/src/simulation/config.ts`: versioned baseline and Black Friday capacities, timings, rates, costs, and incident schedule.
- `apps/web/faultline/src/simulation/random.ts`: stable string-seed hashing and pseudo-random generation.
- `apps/web/faultline/src/simulation/event-queue.ts`: timestamp/sequence-ordered event priority queue.
- `apps/web/faultline/src/simulation/engine.ts`: request lifecycle, service capacity, queues, deadlines, actions, faults, mitigations, and snapshots.
- `apps/web/faultline/src/simulation/retry-policy.ts`: two-retry limit and seeded exponential-backoff calculation.
- `apps/web/faultline/src/simulation/circuit-breaker.ts`: closed/open/half-open dependency state machine.
- `apps/web/faultline/src/challenge/score.ts`: percentile, time-weighted cost, and score calculation.
- `apps/web/faultline/src/challenge/share.ts`: canonical challenge query parsing, URL creation, and share-text formatting.
- `apps/web/faultline/src/challenge/browser-share.ts`: user-initiated native share, clipboard, and selectable fallback adapter.
- `apps/web/faultline/src/controller/simulation-controller.ts`: wall-clock adapter, pause/reset, hidden-tab handling, and subscriptions.
- `apps/web/faultline/src/hooks/use-simulation.ts`: React binding and memoized action dispatchers.
- `apps/web/faultline/src/components/system-diagram.tsx`: selectable service plaques and static topology.
- `apps/web/faultline/src/components/service-pictograms.tsx`: local cut-paper service and health SVG symbols.
- `apps/web/faultline/src/components/request-aggregation.ts`: deterministic lossless glyph-budget aggregation.
- `apps/web/faultline/src/components/request-canvas.tsx`: bounded request drawing, aggregation, reduced-motion and no-canvas fallback.
- `apps/web/faultline/src/components/service-inspector.tsx`: exact service metrics and fault/mitigation controls with disabled reasons.
- `apps/web/faultline/src/components/event-log.tsx`: timestamped significant events.
- `apps/web/faultline/src/components/challenge-slab.tsx`: challenge introduction, live progress, and score result.
- `apps/web/faultline/src/app/app.tsx`: application composition, selection, challenge lifecycle, sharing, and invariant-error recovery.
- `apps/web/faultline/src/app/app.test.tsx`: keyboard, break/fix, result, and sharing fallback integration tests.
- `apps/web/faultline/DESIGN.md` and `.impeccable/design.json`: written only after the final rendered-world review.

---

### Task 1: Scaffold the standalone app and visual shell

**Files:**
- Create: `apps/web/faultline/src/app/app.tsx`
- Create: `apps/web/faultline/src/app/app.test.tsx`
- Create: `apps/web/faultline/src/styles.css`
- Create: `apps/web/faultline/vite.config.mts`
- Create: `apps/web/faultline/package.json`
- Create: `apps/web/faultline/index.html`
- Preserve: `apps/web/faultline/PRODUCT.md`
- Modify: `tsconfig.json`
- Modify: `bun.lock`

**Interfaces:**
- Consumes: the approved visual direction and existing `@nauilabs/ui` package exports.
- Produces: runnable Nx project `@nauilabs/faultline` and an `App` default export used by `src/main.tsx`.

- [ ] **Step 1: Generate the application using the workspace generator**

Invoke the `nx-generate` skill before running the generator. The existing `PRODUCT.md` is the only app file and must remain intact.

```bash
bun nx g @nx/react:application --directory apps/web/faultline --name @nauilabs/faultline --bundler vite --style css --linter oxlint --unitTestRunner vitest --e2eTestRunner none --routing false --port 4211 --skipFormat
```

Invoke `link-workspace-packages` when adding the sibling UI dependency. Use the confirmed font versions and existing Tailwind versions:

```bash
bun add --cwd apps/web/faultline @fontsource-variable/archivo@^5.3.1 @fontsource/atkinson-hyperlegible@^5.3.1 @nauilabs/ui@workspace:*
bun add --cwd apps/web/faultline --dev @tailwindcss/vite@^4.3.5 tailwindcss@^4.3.5
```

Ensure `tsconfig.json` contains:

```json
{
  "path": "./apps/web/faultline"
}
```

- [ ] **Step 2: Write the failing application smoke test**

Replace the generated test with `src/app/app.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import App from './app';

describe('Faultline shell', () => {
  it('opens on a live shop with an immediate action', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Faultline' }),
    ).toBeTruthy();
    expect(screen.getByText('A distributed system you can break.')).toBeTruthy();
    expect(screen.getByText('Select a service. Break something.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Survive Black Friday' })).toBeTruthy();
  });
});
```

Run:

```bash
bun nx test @nauilabs/faultline
```

Expected: FAIL because the generated welcome page does not render the Faultline heading or challenge action.

- [ ] **Step 3: Implement the shell, theme, fonts, and fixed ports**

Set `src/app/app.tsx` to:

```tsx
import { Button } from '@nauilabs/ui/components/button';

export default function App() {
  return (
    <main className="min-h-screen bg-fault-paper text-fault-ink">
      <header className="bg-fault-cobalt px-5 py-4 text-white">
        <h1 className="font-display text-4xl font-black tracking-tight">Faultline</h1>
        <p className="mt-1 text-sm">A distributed system you can break.</p>
      </header>
      <section className="p-5" aria-label="Live online shop">
        <p>Select a service. Break something.</p>
      </section>
      <footer className="border-y-4 border-fault-ink bg-fault-yellow p-4">
        <Button className="min-h-11 rounded-none border-2 border-fault-ink bg-fault-ink text-white">
          Survive Black Friday
        </Button>
      </footer>
    </main>
  );
}
```

Set `src/main.tsx` to:

```tsx
import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import '@fontsource-variable/archivo';
import '@fontsource/atkinson-hyperlegible/400.css';
import '@fontsource/atkinson-hyperlegible/700.css';
import App from './app/app';
import './styles.css';

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

Set `src/styles.css` to:

```css
@import "tailwindcss";

@theme inline {
  --font-sans: "Atkinson Hyperlegible", sans-serif;
  --font-display: "Archivo Variable", sans-serif;
  --color-fault-paper: #F4F1E8;
  --color-fault-ink: #172127;
  --color-fault-cobalt: #2457D6;
  --color-fault-coral: #E85D3F;
  --color-fault-yellow: #F2C94C;
  --color-fault-teal: #2A9D8F;
}

:root {
  font-family: "Atkinson Hyperlegible", sans-serif;
  color: #172127;
  background: #F4F1E8;
  font-synthesis: none;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
}

button,
a,
input {
  font: inherit;
}

:focus-visible {
  outline: 3px solid #172127;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

In `vite.config.mts`, add `tailwindcss()` after `react()`, import it from `@tailwindcss/vite`, and use exactly this server/preview configuration:

```ts
server: { port: 4211, host: 'localhost', strictPort: true },
preview: { port: 4311, host: 'localhost', strictPort: true },
```

Set the document title and description in `index.html`. Put this direction contract as the first child of `<body>`:

```html
<!-- FAULTLINE CONCEPT · 171a2270
THESIS: A public-information exhibit where every request is a visible symbol and every failure changes the whole picture; no dashboard shell.
OWN-WORLD: Paper, ink, cobalt, coral, yellow and teal; cut-paper pictograms, repeated carts, Archivo display type and Atkinson Hyperlegible labels.
STORY: A visitor selects a healthy shop service, breaks it, sees queues and deadlines propagate, applies a fix, and completes a comparable challenge.
FIRST VIEWPORT: A cobalt masthead above a wall-sized five-service diagram, an adjacent yellow-selected inspector, and a full-width Black Friday slab below.
FORM: Isotype public-information exhibition, grounded candidate 4, seed key 171a2270.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md
-->
```

- [ ] **Step 4: Verify the shell and surviving production contract**

Run:

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
bun nx lint @nauilabs/faultline
bun nx build @nauilabs/faultline
```

Use the `Grep` tool to check `apps/web/faultline/dist/index.html` for `171a2270`.

Expected: all Nx commands PASS and the production HTML contains `FAULTLINE CONCEPT · 171a2270`.

- [ ] **Step 5: Commit the runnable shell**

```bash
git add apps/web/faultline tsconfig.json bun.lock
git commit -m "feat(faultline): scaffold live-system exhibit"
```

---

### Task 2: Add deterministic primitives and versioned configuration

**Files:**
- Create: `apps/web/faultline/src/simulation/types.ts`
- Create: `apps/web/faultline/src/simulation/config.ts`
- Create: `apps/web/faultline/src/simulation/random.ts`
- Create: `apps/web/faultline/src/simulation/event-queue.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/random.spec.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/event-queue.spec.ts`

**Interfaces:**
- Consumes: no browser or React APIs.
- Produces: `createRandom(seed: string): Random`, `EventQueue<T>`, `BASE_CONFIG`, `BLACK_FRIDAY_CONFIG`, and all shared simulation types consumed by later tasks.

- [ ] **Step 1: Write failing deterministic primitive tests**

Create `random.spec.ts`:

```ts
import { createRandom } from '../random';

describe('createRandom', () => {
  it('replays the same sequence and derives exponential arrivals', () => {
    const first = createRandom('black-friday-v1');
    const second = createRandom('black-friday-v1');

    expect([first.next(), first.next(), first.next()]).toEqual([
      second.next(),
      second.next(),
      second.next(),
    ]);

    const arrival = createRandom('arrival');
    const interval = arrival.exponential(8);
    expect(interval).toBeGreaterThan(0);
    expect(interval).toEqual(createRandom('arrival').exponential(8));
  });

  it('does not depend on JavaScript string ordering', () => {
    expect(createRandom('faultline').next()).not.toEqual(createRandom('Faultline').next());
  });
});
```

Create `event-queue.spec.ts`:

```ts
import { EventQueue } from '../event-queue';

type Event = { label: string };

describe('EventQueue', () => {
  it('orders equal timestamps by insertion sequence', () => {
    const queue = new EventQueue<Event>();
    queue.push(20, { label: 'later' });
    queue.push(10, { label: 'first' });
    queue.push(10, { label: 'second' });

    expect(queue.pop()).toEqual({ timeMs: 10, sequence: 1, value: { label: 'first' } });
    expect(queue.pop()).toEqual({ timeMs: 10, sequence: 2, value: { label: 'second' } });
    expect(queue.pop()).toEqual({ timeMs: 20, sequence: 0, value: { label: 'later' } });
    expect(queue.length).toBe(0);
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because both modules do not exist.

- [ ] **Step 2: Implement the random generator and event queue**

Create `random.ts`:

```ts
export interface Random {
  next(): number;
  exponential(ratePerSecond: number): number;
  range(min: number, max: number): number;
  pick<T>(values: readonly T[]): T;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed: string): Random {
  let state = hashSeed(seed);
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    exponential: (ratePerSecond) => {
      if (!(ratePerSecond > 0)) throw new Error('Arrival rate must be positive.');
      return Math.ceil((-Math.log(1 - next()) / ratePerSecond) * 1000);
    },
    range: (min, max) => min + next() * (max - min),
    pick: (values) => {
      if (!values.length) throw new Error('Cannot pick from an empty collection.');
      return values[Math.floor(next() * values.length)];
    },
  };
}
```

Create `event-queue.ts`:

```ts
export interface QueuedEvent<T> {
  timeMs: number;
  sequence: number;
  value: T;
}

export class EventQueue<T> {
  private readonly values: QueuedEvent<T>[] = [];
  private nextSequence = 0;

  get length(): number {
    return this.values.length;
  }

  push(timeMs: number, value: T): void {
    const event = { timeMs, sequence: this.nextSequence++, value };
    this.values.push(event);
    this.values.sort((left, right) => left.timeMs - right.timeMs || left.sequence - right.sequence);
  }

  peek(): QueuedEvent<T> | undefined {
    return this.values[0];
  }

  pop(): QueuedEvent<T> | undefined {
    return this.values.shift();
  }
}
```

The queue is intentionally small and deterministic; replace sorting with a binary heap only if profiling demonstrates a need while preserving identical ordering.

- [ ] **Step 3: Define the shared contracts and exact baseline configuration**

Create `types.ts` with these public contracts:

```ts
export type ServiceId = 'gateway' | 'orders' | 'payments' | 'database' | 'queue';
export type InstanceId = `${ServiceId}-0` | `${ServiceId}-1`;
export type EdgeId = 'gateway-orders' | 'orders-database' | 'orders-payments' | 'payments-database' | 'orders-queue';
export type Health = 'healthy' | 'degraded' | 'down';
export type RequestKind = 'checkout' | 'flood';
export type RequestStatus = 'waiting' | 'processing' | 'retrying' | 'succeeded' | 'failed';

export interface ServiceConfig {
  capacity: number;
  latencyMs: number;
  queueCapacity: number;
}

export interface ScenarioConfig {
  version: number;
  seed: string;
  durationMs: number | null;
  arrivalRatePerSecond: number;
  floodRatePerSecond: number;
  slowMultiplier: number;
  overallDeadlineMs: number;
  attemptTimeoutMs: number;
  retryBaseDelayMs: number;
  breakerCooldownMs: number;
  services: Record<ServiceId, ServiceConfig>;
  trafficWaves: { atMs: number; ratePerSecond: number }[];
  incidents: { atMs: number; serviceId: ServiceId; kind: 'slow' | 'crash' }[];
}

export interface InstanceSnapshot {
  id: InstanceId;
  crashed: boolean;
  inFlight: number;
}

export interface ServiceSnapshot {
  id: ServiceId;
  health: Health;
  slowed: boolean;
  flooded: boolean;
  queueDepth: number;
  inFlight: number;
  completed: number;
  latencyMs: number;
  fulfillmentLagMs: number | null;
  instances: InstanceSnapshot[];
}

export interface RequestSnapshot {
  id: number;
  idempotencyKey: string;
  kind: RequestKind;
  serviceId: ServiceId;
  edgeId: EdgeId | null;
  status: RequestStatus;
  attempt: number;
  progress: number;
  failureReason: string | null;
  totalLatencyMs: number | null;
  attemptedStages: ServiceId[];
}

export interface EventRecord {
  id: number;
  timeMs: number;
  serviceId: ServiceId | null;
  kind: 'action' | 'incident' | 'breaker' | 'challenge' | 'system';
  message: string;
}

export interface SimulationMetrics {
  admittedCheckouts: number;
  successfulCheckouts: number;
  failedCheckouts: number;
  successfulLatenciesMs: number[];
  attempts: Record<ServiceId, number>;
  cacheHits: number;
  cacheMisses: number;
  databaseReads: number;
  databaseWrites: number;
  mitigationCostMs: number;
  lastCostTimeMs: number;
}

export interface SimulationSnapshot {
  timeMs: number;
  running: boolean;
  ended: boolean;
  services: Record<ServiceId, ServiceSnapshot>;
  requests: RequestSnapshot[];
  events: EventRecord[];
  retries: Record<EdgeId, boolean>;
  breakers: Record<EdgeId, 'closed' | 'open' | 'half-open'>;
  breakersEnabled: Record<EdgeId, boolean>;
  cacheEnabled: boolean;
  activeMitigationCost: number;
  metrics: SimulationMetrics;
}

export type SimulationAction =
  | { type: 'crash-instance'; serviceId: ServiceId; instanceId: InstanceId }
  | { type: 'restore-service'; serviceId: ServiceId }
  | { type: 'slow-service'; serviceId: ServiceId; enabled: boolean }
  | { type: 'flood-service'; serviceId: ServiceId; enabled: boolean }
  | { type: 'set-retries'; edgeId: EdgeId; enabled: boolean }
  | { type: 'set-breaker'; edgeId: EdgeId; enabled: boolean }
  | { type: 'set-cache'; enabled: boolean }
  | { type: 'add-replica'; serviceId: ServiceId }
  | { type: 'remove-replica'; serviceId: ServiceId };

export interface Simulation {
  getSnapshot(): SimulationSnapshot;
  advanceTo(timeMs: number): SimulationSnapshot;
  dispatch(action: SimulationAction): SimulationSnapshot;
}
```

Create `config.ts`:

```ts
import type { EdgeId, ScenarioConfig } from './types';

export const EDGE_IDS: EdgeId[] = [
  'gateway-orders',
  'orders-database',
  'orders-payments',
  'payments-database',
  'orders-queue',
];

export const BASE_CONFIG: ScenarioConfig = {
  version: 1,
  seed: 'free-play-v1',
  durationMs: null,
  arrivalRatePerSecond: 8,
  floodRatePerSecond: 30,
  slowMultiplier: 4,
  overallDeadlineMs: 3000,
  attemptTimeoutMs: 900,
  retryBaseDelayMs: 100,
  breakerCooldownMs: 2000,
  services: {
    gateway: { capacity: 32, latencyMs: 20, queueCapacity: 120 },
    orders: { capacity: 12, latencyMs: 60, queueCapacity: 120 },
    payments: { capacity: 8, latencyMs: 180, queueCapacity: 100 },
    database: { capacity: 10, latencyMs: 120, queueCapacity: 120 },
    queue: { capacity: 5, latencyMs: 120, queueCapacity: 120 },
  },
  trafficWaves: [],
  incidents: [],
};

export const BLACK_FRIDAY_CONFIG: ScenarioConfig = {
  ...BASE_CONFIG,
  seed: 'black-friday-v1',
  durationMs: 90_000,
  trafficWaves: [
    { atMs: 0, ratePerSecond: 8 },
    { atMs: 10_000, ratePerSecond: 18 },
    { atMs: 20_000, ratePerSecond: 32 },
    { atMs: 35_000, ratePerSecond: 40 },
    { atMs: 75_000, ratePerSecond: 24 },
  ],
  incidents: [
    { atMs: 25_000, serviceId: 'payments', kind: 'slow' },
    { atMs: 55_000, serviceId: 'queue', kind: 'crash' },
  ],
};

export const MITIGATION_COSTS = {
  replica: 20,
  cache: 12,
  breaker: 4,
  retries: 2,
} as const;
```

- [ ] **Step 4: Verify and commit the deterministic foundation**

Run `bun nx test @nauilabs/faultline` and `bun nx typecheck @nauilabs/faultline`; expected PASS.

```bash
git add apps/web/faultline/src/simulation
git commit -m "feat(faultline): add deterministic simulation primitives"
```

---

### Task 3: Implement the healthy request lifecycle and capacity model

**Files:**
- Create: `apps/web/faultline/src/simulation/engine.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/engine.spec.ts`

**Interfaces:**
- Consumes: `Simulation`, `SimulationAction`, `ScenarioConfig`, `EventQueue`, `Random`, `BASE_CONFIG`, and `EDGE_IDS`.
- Produces: `createSimulation(config?: ScenarioConfig): Simulation` and immutable snapshots consumed by the controller and every UI component.

- [ ] **Step 1: Write failing lifecycle, capacity, and replay tests**

Create `engine.spec.ts`:

```ts
import { BLACK_FRIDAY_CONFIG, BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';

function config(overrides: Partial<typeof BASE_CONFIG> = {}): typeof BASE_CONFIG {
  return { ...BASE_CONFIG, seed: 'engine-test', ...overrides };
}

describe('simulation request lifecycle', () => {
  it('admits and completes real multi-stage checkouts', () => {
    const simulation = createSimulation(config());
    const snapshot = simulation.advanceTo(5_000);

    expect(snapshot.metrics.admittedCheckouts).toBeGreaterThan(10);
    expect(snapshot.metrics.successfulCheckouts).toBeGreaterThan(0);
    expect(snapshot.metrics.failedCheckouts).toBe(0);
    expect(snapshot.services.payments.completed).toBeGreaterThan(0);
    expect(snapshot.services.database.completed).toBeGreaterThan(snapshot.services.payments.completed);
    expect(snapshot.requests.every((request) => request.status !== 'failed')).toBe(true);
  });

  it('rejects excess work when a finite waiting queue is full', () => {
    const simulation = createSimulation(config({
      arrivalRatePerSecond: 40,
      services: {
        ...BASE_CONFIG.services,
        payments: { capacity: 1, latencyMs: 1_000, queueCapacity: 1 },
      },
    }));

    const snapshot = simulation.advanceTo(2_000);
    expect(snapshot.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(snapshot.services.payments.queueDepth).toBeLessThanOrEqual(1);
  });

  it('replays the same seed and action timestamps exactly', () => {
    const first = createSimulation(BLACK_FRIDAY_CONFIG);
    const second = createSimulation(BLACK_FRIDAY_CONFIG);

    first.advanceTo(24_000);
    second.advanceTo(24_000);
    first.dispatch({ type: 'set-cache', enabled: true });
    second.dispatch({ type: 'set-cache', enabled: true });

    expect(first.advanceTo(90_000)).toEqual(second.advanceTo(90_000));
  });

  it('never moves backward and stops at the scenario end', () => {
    const simulation = createSimulation(BLACK_FRIDAY_CONFIG);
    simulation.advanceTo(90_000);
    expect(simulation.advanceTo(100_000).timeMs).toBe(90_000);
    expect(simulation.getSnapshot().ended).toBe(true);
    expect(() => simulation.advanceTo(20_000)).toThrow('Simulation time cannot move backward.');
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because `engine.ts` does not exist.

- [ ] **Step 2: Implement the event-driven request pipeline**

Create `engine.ts` with `createSimulation(config: ScenarioConfig = BASE_CONFIG): Simulation`. Use these exact internal event variants:

```ts
type EngineEvent =
  | { kind: 'arrival'; requestId: number; target?: ServiceId }
  | { kind: 'attempt-timeout'; requestId: number; attempt: number }
  | { kind: 'service-complete'; requestId: number; attempt: number; instanceId: InstanceId; serviceId: ServiceId }
  | { kind: 'deadline'; requestId: number }
  | { kind: 'retry'; requestId: number }
  | { kind: 'breaker-probe'; edgeId: EdgeId }
  | { kind: 'wave'; ratePerSecond: number }
  | { kind: 'incident'; serviceId: ServiceId; incident: 'slow' | 'crash' }
  | { kind: 'end' };
```

Use this exact stage sequence and dependency mapping:

```ts
const CHECKOUT_STAGES = [
  { serviceId: 'gateway', edgeId: null, databaseOperation: null },
  { serviceId: 'orders', edgeId: 'gateway-orders', databaseOperation: null },
  { serviceId: 'database', edgeId: 'orders-database', databaseOperation: 'read' },
  { serviceId: 'payments', edgeId: 'orders-payments', databaseOperation: null },
  { serviceId: 'database', edgeId: 'payments-database', databaseOperation: 'write' },
  { serviceId: 'queue', edgeId: 'orders-queue', databaseOperation: null },
] as const;
```

Implement request state with this shape:

```ts
interface MutableRequest {
  id: number;
  kind: RequestKind;
  stageIndex: number;
  serviceId: ServiceId;
  status: RequestStatus;
  attempt: number;
  arrivedAtMs: number;
  startedAtMs: number;
  deadlineAtMs: number;
  instanceId: InstanceId | null;
  idempotencyKey: string;
  cacheKey: number;
  failureReason: string | null;
  totalLatencyMs: number | null;
  attemptedStages: ServiceId[];
}
```

The engine implementation must keep separate mutable request records, durable fulfillment jobs, service-instance records, per-service FIFO waiting arrays, breaker windows, and scheduled events. Create independent streams with `createRandom(`${config.seed}:arrivals`)`, `:service`, `:cache`, and `:jitter` so toggling a mitigation does not perturb the offered-checkout arrival sequence. Increment `metrics.attempts[serviceId]` whenever an attempt actually starts, and maintain the cache/database counters in Tasks 3 and 6. `activeMitigationCost` is recomputed from active mitigations whenever an action is applied. `advanceTo` follows this concrete loop:

```ts
const boundedTargetMs = Math.min(targetMs, config.durationMs ?? targetMs);
while (queue.peek() && queue.peek()!.timeMs <= boundedTargetMs) {
  const event = queue.pop()!;
  timeMs = event.timeMs;
  accrueMitigationCost(timeMs);
  processEvent(event.value);
}
timeMs = boundedTargetMs;
accrueMitigationCost(timeMs);
return getSnapshot();
```

Implement these behavioral rules directly in the event handlers:

- `arrival` creates a checkout at Gateway or flood work at its target. Increment `admittedCheckouts` only for checkout arrivals. Schedule the next arrival from the current wave rate and `random.exponential`.
- A service accepts work only when its waiting array is below `queueCapacity`; otherwise fail a checkout with `queue-full` or discard flood work.
- Select the healthy instance with the lowest `inFlight`, breaking ties by instance id. Start immediately when capacity is available; otherwise append to FIFO.
- Service duration is `latencyMs * random.range(0.8, 1.2)`, multiplied by `slowMultiplier` when slowed. Cache hits skip the entire read stage.
- `service-complete` releases the occupied instance exactly once when its occupancy record is still present, even if the caller already timed out. A crash may already have released that occupancy; a late completion then releases nothing and cannot produce a negative slot count. A still-active request advances to the next stage. Queue acceptance durably enqueues the fulfillment job and records checkout success and total latency at that instant; a separate internal fulfillment job occupies Queue worker capacity, and its completion updates `fulfillmentLagMs` without changing checkout totals again. Durable Queue admission requires at least one non-crashed worker; during a full Queue outage, undurable admissions wait within the finite limit until restoration or their original checkout deadlines.
- `attempt-timeout` fails only the matching active attempt. The underlying service completion event still releases capacity later.
- `deadline` abandons a logical checkout once. Expired FIFO checkout entries are discarded before starting queued work; a fulfillment job that was already durably enqueued survives its caller's deadline.
- `wave` updates the arrival rate and schedules the next arrival at that rate. `incident` invokes the same state transition as user faults. `end` sets `ended` and prevents later event processing.
- `getSnapshot` constructs fresh arrays and objects, sorts visible requests by id, caps returned log entries to the latest 12, and never exposes mutable internal records. Derive each active request's `progress` from its stored service start/duration at snapshot time, clamped to 0–1; waiting/retrying requests use 0 and terminal requests use 1. `latencyMs` is the arithmetic mean of actual completed attempt durations for that service, or 0 before any completion; Queue `fulfillmentLagMs` is the latest completed durable job's worker-completion time minus durable-enqueue time, or null before any completion.

Implement the public actions as no-op-safe idempotent transitions, except unknown instance ownership and backward time, which throw descriptive errors. `crash-instance` fails that instance's active calls, releases each occupancy record exactly once, clears its available capacity, and records a labeled event; late completions do not release those slots again. `restore-service` restores every instance, clears slowness, stops that service's flood stream, and starts eligible queued work. `flood-service` schedules or suppresses the flood stream. `add-replica` adds only `${serviceId}-1`; `remove-replica` removes only the additional instance after failing its active calls. Record mitigation state before snapshots so Task 6 can complete its detailed behavior without changing public contracts.

- [ ] **Step 3: Run lifecycle tests and typecheck**

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
```

Expected: all lifecycle tests PASS. If the healthy-flow test fails, inspect event traces and capacity accounting before changing test values; do not introduce scripted request successes.

- [ ] **Step 4: Commit the request engine**

```bash
git add apps/web/faultline/src/simulation/engine.ts apps/web/faultline/src/simulation/__tests__/engine.spec.ts
git commit -m "feat(faultline): model request capacity and lifecycle"
```

---

### Task 4: Complete crash, slowdown, flood, timeout, and recovery behavior

**Files:**
- Modify: `apps/web/faultline/src/simulation/engine.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/faults.spec.ts`

**Interfaces:**
- Consumes: `createSimulation`, `SimulationAction`, and the mutable event handlers from Task 3.
- Produces: fault behavior and causal `EventRecord` messages used by the inspector and event log.

- [ ] **Step 1: Write failing fault and recovery tests**

Create `faults.spec.ts`:

```ts
import { BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';

describe('fault injection', () => {
  it('crashes the only payments instance and recovers without resetting traffic', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'crash' });
    simulation.advanceTo(500);
    simulation.dispatch({ type: 'crash-instance', serviceId: 'payments', instanceId: 'payments-0' });

    expect(simulation.getSnapshot().services.payments.health).toBe('down');
    const down = simulation.advanceTo(4_000);
    expect(down.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(down.events.some((event) => event.message.includes('Payments stopped'))).toBe(true);

    simulation.dispatch({ type: 'restore-service', serviceId: 'payments' });
    const recovered = simulation.advanceTo(10_000);
    expect(recovered.services.payments.health).toBe('healthy');
    expect(recovered.metrics.successfulCheckouts).toBeGreaterThan(down.metrics.successfulCheckouts);
  });

  it('forms queues under slowdown and adds competing load under flood', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'slow-flood' });
    simulation.dispatch({ type: 'slow-service', serviceId: 'database', enabled: true });
    simulation.dispatch({ type: 'flood-service', serviceId: 'database', enabled: true });

    const loaded = simulation.advanceTo(2_000);
    expect(loaded.services.database.slowed).toBe(true);
    expect(loaded.services.database.flooded).toBe(true);
    expect(loaded.services.database.queueDepth).toBeGreaterThan(0);

    simulation.dispatch({ type: 'flood-service', serviceId: 'database', enabled: false });
    simulation.dispatch({ type: 'restore-service', serviceId: 'database' });
    expect(simulation.getSnapshot().services.database.flooded).toBe(false);
  });

  it('keeps caller deadlines independent from server completion', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'deadline',
      overallDeadlineMs: 100,
      services: {
        ...BASE_CONFIG.services,
        gateway: { capacity: 1, latencyMs: 500, queueCapacity: 10 },
      },
    });

    const snapshot = simulation.advanceTo(1_000);
    expect(snapshot.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(snapshot.services.gateway.inFlight).toBe(0);
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL on any unimplemented fault transition or message.

- [ ] **Step 2: Implement fault transitions and exact causal messages**

Add this formatter and use title-cased service labels from a single map:

```ts
const SERVICE_LABELS: Record<ServiceId, string> = {
  gateway: 'Gateway',
  orders: 'Orders',
  payments: 'Payments',
  database: 'Database',
  queue: 'Queue',
};

function faultMessage(serviceId: ServiceId, fault: 'crash' | 'slow' | 'flood' | 'restore'): string {
  if (fault === 'crash') return `${SERVICE_LABELS[serviceId]} stopped. Callers are waiting, and their deadlines are still running.`;
  if (fault === 'slow') return `${SERVICE_LABELS[serviceId]} is slow. Work occupies capacity longer and queues can grow.`;
  if (fault === 'flood') return `${SERVICE_LABELS[serviceId]} is flooded. Extra work now competes for the same capacity.`;
  return `${SERVICE_LABELS[serviceId]} restored. Queued work can recover if capacity is available.`;
}
```

Crash must fail in-flight logical attempts as `instance-crashed`, release each instance occupancy exactly once, preserve not-yet-durable queued checkouts until their own deadlines, preserve durable fulfillment jobs for recovery, and start no new work on the crashed instance. Restoring starts queued FIFO work immediately. Flood arrivals carry `kind: 'flood'`, never change checkout metrics, and use the same service capacity and queue limits. A disabled flood prevents future flood arrivals but does not erase work already accepted.

Compute `health` in snapshots as:

```ts
const health: Health = instances.every((instance) => instance.crashed)
  ? 'down'
  : slowed || instances.some((instance) => instance.crashed)
    ? 'degraded'
    : 'healthy';
```

Ensure `advanceTo` at a scenario incident timestamp processes the incident before any later event at that timestamp according to insertion sequence, and records the incident with `kind: 'incident'`.

- [ ] **Step 3: Verify and commit fault behavior**

Run `bun nx test @nauilabs/faultline` and `bun nx typecheck @nauilabs/faultline`; expected PASS.

```bash
git add apps/web/faultline/src/simulation/engine.ts apps/web/faultline/src/simulation/__tests__/faults.spec.ts
git commit -m "feat(faultline): add cascading fault and recovery behavior"
```

---

### Task 5: Add bounded retries and dependency circuit breakers

**Files:**
- Create: `apps/web/faultline/src/simulation/retry-policy.ts`
- Create: `apps/web/faultline/src/simulation/circuit-breaker.ts`
- Modify: `apps/web/faultline/src/simulation/engine.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/retry-policy.spec.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/circuit-breaker.spec.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/mitigations.spec.ts`

**Interfaces:**
- Consumes: seeded `:jitter` random stream, `attempt-timeout`, `service-complete`, `EdgeId`, `retryBaseDelayMs`, and `breakerCooldownMs`.
- Produces: `nextRetryDelayMs`, `CircuitBreaker`, stable idempotency keys across retries, and `breakersEnabled` in snapshots.

- [ ] **Step 1: Write failing retry and breaker unit tests**

Create `retry-policy.spec.ts`:

```ts
import { nextRetryDelayMs } from '../retry-policy';

describe('nextRetryDelayMs', () => {
  it('allows exactly two additional attempts with exponential backoff and jitter', () => {
    expect(nextRetryDelayMs(1, 100, () => 0)).toBe(100);
    expect(nextRetryDelayMs(2, 100, () => 0.5)).toBe(250);
    expect(nextRetryDelayMs(3, 100, () => 0.5)).toBeNull();
  });
});
```

Create `circuit-breaker.spec.ts`:

```ts
import { CircuitBreaker } from '../circuit-breaker';

function observe(breaker: CircuitBreaker, succeeded: boolean, timeMs: number) {
  const permit = breaker.beginCall(timeMs);
  expect(permit).not.toBeNull();
  breaker.finishCall(permit!, succeeded, timeMs);
}

describe('CircuitBreaker', () => {
  it('opens at a 50% failure rate after five calls and rejects during cooldown', () => {
    const breaker = new CircuitBreaker(2_000);
    [true, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });

    expect(breaker.state).toBe('open');
    expect(breaker.beginCall(1_999)).toBeNull();
  });

  it('admits one half-open probe and closes only after success', () => {
    const breaker = new CircuitBreaker(2_000);
    [false, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });

    const probe = breaker.beginCall(2_004);
    expect(probe).toEqual({ probe: true });
    expect(breaker.state).toBe('half-open');
    expect(breaker.beginCall(2_004)).toBeNull();
    breaker.finishCall(probe!, true, 2_014);
    expect(breaker.state).toBe('closed');
  });

  it('reopens after a failed half-open probe', () => {
    const breaker = new CircuitBreaker(100);
    [false, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });
    const probe = breaker.beginCall(104);
    breaker.finishCall(probe!, false, 104);
    expect(breaker.state).toBe('open');
  });

  it('retains only the latest ten closed-call observations', () => {
    const breaker = new CircuitBreaker(100);
    for (let index = 0; index < 12; index += 1) observe(breaker, true, index);
    expect(breaker.observedCallCount).toBe(10);
    expect(breaker.state).toBe('closed');
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because both policy modules do not exist.

- [ ] **Step 2: Implement the retry policy and breaker state machine**

Create `retry-policy.ts`:

```ts
export const MAX_ATTEMPTS = 3;

export function nextRetryDelayMs(
  completedAttempt: number,
  baseDelayMs: number,
  random: () => number,
): number | null {
  if (completedAttempt < 1 || completedAttempt >= MAX_ATTEMPTS) return null;
  const backoff = baseDelayMs * 2 ** (completedAttempt - 1);
  return Math.ceil(backoff + random() * baseDelayMs);
}
```

Create `circuit-breaker.ts`:

```ts
export type BreakerState = 'closed' | 'open' | 'half-open';
export interface BreakerPermit { probe: boolean }

export class CircuitBreaker {
  private outcomes: boolean[] = [];
  private openedAtMs = Number.NEGATIVE_INFINITY;
  private probeInFlight = false;
  private currentState: BreakerState = 'closed';

  constructor(private readonly cooldownMs: number) {}

  get state(): BreakerState {
    return this.currentState;
  }

  get observedCallCount(): number {
    return this.outcomes.length;
  }

  beginCall(timeMs: number): BreakerPermit | null {
    this.advance(timeMs);
    if (this.currentState === 'open') return null;
    if (this.currentState === 'half-open') {
      if (this.probeInFlight) return null;
      this.probeInFlight = true;
      return { probe: true };
    }
    return { probe: false };
  }

  finishCall(permit: BreakerPermit, succeeded: boolean, timeMs: number): void {
    if (permit.probe) {
      if (this.currentState !== 'half-open') return;
      this.probeInFlight = false;
      if (succeeded) this.reset();
      else this.open(timeMs);
      return;
    }
    if (this.currentState !== 'closed') return;
    this.outcomes.push(succeeded);
    if (this.outcomes.length > 10) this.outcomes.shift();
    const failures = this.outcomes.filter((outcome) => !outcome).length;
    if (this.outcomes.length >= 5 && failures / this.outcomes.length >= 0.5) {
      this.open(timeMs);
    }
  }

  advance(timeMs: number): void {
    if (this.currentState === 'open' && timeMs - this.openedAtMs >= this.cooldownMs) {
      this.currentState = 'half-open';
      this.probeInFlight = false;
    }
  }

  reset(): void {
    this.outcomes = [];
    this.probeInFlight = false;
    this.currentState = 'closed';
  }

  private open(timeMs: number): void {
    this.openedAtMs = timeMs;
    this.probeInFlight = false;
    this.currentState = 'open';
  }
}
```

- [ ] **Step 3: Integrate both policies without duplicating logical work**

Add `mitigations.spec.ts`:

```ts
import { BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';

const retryConfig = {
  ...BASE_CONFIG,
  seed: 'retry-integration',
  arrivalRatePerSecond: 2,
  overallDeadlineMs: 5_000,
  attemptTimeoutMs: 50,
  services: {
    ...BASE_CONFIG.services,
    orders: { capacity: 1, latencyMs: 500, queueCapacity: 20 },
  },
};

describe('retry integration', () => {
  it('caps attempts, amplifies real dependency load, and preserves idempotency keys', () => {
    const plain = createSimulation(retryConfig);
    const retried = createSimulation(retryConfig);
    retried.dispatch({ type: 'set-retries', edgeId: 'gateway-orders', enabled: true });

    const plainSnapshot = plain.advanceTo(2_000);
    const retriedSnapshot = retried.advanceTo(2_000);
    expect(retriedSnapshot.metrics.attempts.orders).toBeGreaterThan(
      plainSnapshot.metrics.attempts.orders,
    );
    expect(Math.max(...retriedSnapshot.requests.map((request) => request.attempt))).toBeLessThanOrEqual(3);

    const checkoutIds = retriedSnapshot.requests
      .filter((request) => request.kind === 'checkout')
      .map((request) => request.id);
    expect(new Set(checkoutIds).size).toBe(checkoutIds.length);
    for (const request of retriedSnapshot.requests) {
      expect(request.idempotencyKey).toBe(`checkout-${request.id}`);
    }
  });
});
```

In `engine.ts`, keep one `CircuitBreaker` instance and one `breakersEnabled` flag per edge. On `set-breaker`, reset that edge's breaker to closed, record an action event, and schedule its `breaker-probe` event whenever it opens. The probe event calls `advance(timeMs)` so snapshots become half-open at cooldown even if no new call arrives. `beginCall` runs before admitting work to the dependency. An open or occupied half-open breaker fails the upstream checkout immediately with non-retryable `breaker-open`, does not increment dependency attempts, and does not invoke the dependency's random service-time stream.

For each allowed dependency call, retain the returned permit with the attempt. Record exactly one breaker outcome when that attempt resolves as success or transient failure; an abandoned duplicate completion must not record a second outcome. Half-open success closes the breaker and logs `Caller → Dependency circuit closed after a successful probe.` Failure reopens it and logs the corresponding reopen event. Disabling a breaker removes its configured cost and resets its window without resetting traffic.

On a transient failure or matching attempt timeout, call `nextRetryDelayMs(request.attempt, config.retryBaseDelayMs, jitter.next)`. If retries are enabled on the current edge, a delay is returned, and the overall deadline is later than the retry timestamp, increment the attempt on execution, retain `checkout-${request.id}`, set status to `retrying`, and schedule `retry`. Otherwise fail the checkout once with its original reason. Retry delay is capped by the original deadline; no retry creates another entry in `admittedCheckouts` or another idempotency key. Attempt numbers reset to one when a request advances to a different dependency edge.

Extend attempt/completion event payloads with the current `stageIndex` and a monotonically unique internal attempt token. Both the timeout and completion handlers must compare that token with the request's active token so a late completion cannot finish a newer retry. Server capacity release still occurs for timed-out attempts whose occupancy remains present; crash-released occupancy is not released a second time.

- [ ] **Step 4: Verify and commit failure mitigations**

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
```

Expected: retry limits, amplification, idempotency, breaker thresholds, cooldown, one-probe behavior, and recovery tests PASS.

```bash
git add apps/web/faultline/src/simulation
git commit -m "feat(faultline): add retries and circuit breakers"
```

---

### Task 6: Implement deterministic caching and replica failover

**Files:**
- Modify: `apps/web/faultline/src/simulation/engine.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/cache-replica.spec.ts`

**Interfaces:**
- Consumes: `orders-database`, `payments-database`, `databaseOperation`, `cacheKey`, `set-cache`, `add-replica`, `remove-replica`, and per-instance snapshots.
- Produces: deterministic product-read hits, uncached writes, one additional per-instance capacity, and stable least-loaded assignment.

- [ ] **Step 1: Add instance completion accounting and failing tests**

Add `completed: number` to `InstanceSnapshot` in `types.ts`, increment it on each actual service completion, and expose it through immutable snapshots. Create `cache-replica.spec.ts`:

```ts
import { BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';

describe('cache and replicas', () => {
  it('serves repeated product reads while preserving payment writes', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'cache' });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    const snapshot = simulation.advanceTo(5_000);

    expect(snapshot.cacheEnabled).toBe(true);
    expect(snapshot.metrics.cacheHits).toBeGreaterThan(0);
    expect(snapshot.metrics.cacheMisses).toBeGreaterThan(0);
    expect(snapshot.metrics.databaseReads).toBe(snapshot.metrics.cacheMisses);
    expect(snapshot.metrics.databaseWrites).toBeGreaterThan(0);
  });

  it('clears the cache when disabled and never caches payment writes', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'cache-off' });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.advanceTo(2_000);
    simulation.dispatch({ type: 'set-cache', enabled: false });

    expect(simulation.getSnapshot().cacheEnabled).toBe(false);
    const before = simulation.getSnapshot().metrics.cacheHits;
    simulation.advanceTo(4_000);
    expect(simulation.getSnapshot().metrics.cacheHits).toBe(before);
    expect(simulation.getSnapshot().metrics.databaseWrites).toBeGreaterThan(0);
  });

  it('distributes work and survives a single-instance crash', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'replica',
      arrivalRatePerSecond: 30,
    });
    simulation.dispatch({ type: 'add-replica', serviceId: 'payments' });
    simulation.advanceTo(5_000);
    const loaded = simulation.getSnapshot();
    expect(loaded.services.payments.instances).toHaveLength(2);
    expect(loaded.services.payments.instances[0].completed).toBeGreaterThan(0);
    expect(loaded.services.payments.instances[1].completed).toBeGreaterThan(0);

    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'payments',
      instanceId: 'payments-0',
    });
    expect(simulation.getSnapshot().services.payments.health).toBe('degraded');
    const beforeSuccess = simulation.getSnapshot().metrics.successfulCheckouts;
    const after = simulation.advanceTo(10_000);
    expect(after.services.payments.instances[1].crashed).toBe(false);
    expect(after.metrics.successfulCheckouts).toBeGreaterThan(beforeSuccess);
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL until read-path caching and complete replica accounting are implemented.

- [ ] **Step 2: Implement the cache and replica rules**

Use a fixed eight-entry product catalog and `cacheKey = cacheRandom.pick([0, 1, 2, 3, 4, 5, 6, 7])` when each checkout is created. Maintain `Map<number, true>` inside the engine. Only `orders-database` with `databaseOperation === 'read'` consults the map. On a hit, increment `cacheHits`, skip the Database queue and service-time random draw, and advance immediately to Payments. On a miss, increment both `cacheMisses` and `databaseReads`, run the ordinary Database stage, and insert the key only after a successful read response. Disabling the cache clears the map; enabling it starts with an empty map. Idempotent retries of the same read cannot create another logical catalog entry.

For `payments-database` with `databaseOperation === 'write'`, increment `databaseWrites` for every actual attempt, never consult the map, and never skip the service. Cache behavior changes timing and request paths only; it does not directly mutate score totals.

`add-replica` creates `${serviceId}-1` with the selected service's configured per-instance capacity and increments active cost by 20 while present. Repeating it is an idempotent no-op. Choose the non-crashed instance with the lowest `inFlight`, then lexicographically smallest id, both for immediate starts and when draining FIFO work. Each running attempt owns exactly one slot on its chosen instance. Removing or crashing a replica fails its active logical attempts through the normal transient-failure path, releases those slots, and immediately drains queued work to surviving instances. `remove-replica` on the base instance is a no-op with a visible inspector reason; it never removes `${serviceId}-0`.

- [ ] **Step 3: Verify and commit path/capacity mitigations**

Run `bun nx test @nauilabs/faultline` and `bun nx typecheck @nauilabs/faultline`; expected PASS.

```bash
git add apps/web/faultline/src/simulation
git commit -m "feat(faultline): add cache and replica recovery"
```

---

### Task 7: Implement the Black Friday challenge, scoring, and canonical sharing data

**Files:**
- Create: `apps/web/faultline/src/challenge/score.ts`
- Create: `apps/web/faultline/src/challenge/share.ts`
- Test: `apps/web/faultline/src/challenge/__tests__/score.spec.ts`
- Test: `apps/web/faultline/src/challenge/__tests__/share.spec.ts`
- Test: `apps/web/faultline/src/simulation/__tests__/challenge.spec.ts`

**Interfaces:**
- Consumes: `BLACK_FRIDAY_CONFIG`, `MITIGATION_COSTS`, `SimulationMetrics`, and `SimulationSnapshot`.
- Produces: `ChallengeScore`, `nearestRankPercentile`, `calculateChallengeScore`, `parseChallengeQuery`, `createChallengeUrl`, and `createShareSummary`.

- [ ] **Step 1: Write failing schedule, score, and sharing tests**

Create `challenge.spec.ts`:

```ts
import { BLACK_FRIDAY_CONFIG } from '../config';
import { createSimulation } from '../engine';

describe('Black Friday schedule', () => {
  it('announces both incidents and ends at exactly 90 simulated seconds', () => {
    const simulation = createSimulation(BLACK_FRIDAY_CONFIG);
    const before = simulation.advanceTo(24_999);
    expect(before.services.payments.slowed).toBe(false);

    const slowed = simulation.advanceTo(25_000);
    expect(slowed.services.payments.slowed).toBe(true);
    const outage = simulation.advanceTo(55_000);
    expect(outage.services.queue.health).toBe('down');
    expect(outage.events.some((event) => event.kind === 'incident')).toBe(true);

    const ended = simulation.advanceTo(100_000);
    expect(ended.timeMs).toBe(90_000);
    expect(ended.ended).toBe(true);
    expect(ended.running).toBe(false);
  });
});
```

Create `score.spec.ts`:

```ts
import { BASE_CONFIG } from '../../simulation/config';
import { createSimulation } from '../../simulation/engine';
import { calculateChallengeScore, nearestRankPercentile } from '../score';

const zeroMetrics = {
  admittedCheckouts: 0,
  successfulCheckouts: 0,
  failedCheckouts: 0,
  successfulLatenciesMs: [],
  mitigationCostMs: 0,
  lastCostTimeMs: 90_000,
};

describe('challenge scoring', () => {
  it('uses nearest-rank p95 and handles zero admitted or successful checkouts', () => {
    expect(nearestRankPercentile([100, 200, 300, 400], 0.95)).toBe(400);
    expect(nearestRankPercentile([], 0.95)).toBeNull();
    expect(calculateChallengeScore(zeroMetrics, 90_000).score).toBe(10);
    expect(calculateChallengeScore({ ...zeroMetrics, admittedCheckouts: 10 }, 90_000).completionRate).toBe(0);
  });

  it('weights completion, clamps latency, and bounds the total', () => {
    const score = calculateChallengeScore({
      ...zeroMetrics,
      admittedCheckouts: 10,
      successfulCheckouts: 10,
      successfulLatenciesMs: Array(10).fill(800),
    }, 90_000);
    expect(score).toMatchObject({ score: 100, completionRate: 1, p95SuccessfulLatencyMs: 800 });
    expect(calculateChallengeScore({ ...zeroMetrics, mitigationCostMs: 9_000_000 }, 90_000).score).toBe(0);
  });

  it('integrates mitigation changes over simulated active time', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, durationMs: 10_000 });
    simulation.advanceTo(2_000);
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.advanceTo(6_000);
    simulation.dispatch({ type: 'set-retries', edgeId: 'orders-payments', enabled: true });
    simulation.dispatch({ type: 'set-breaker', edgeId: 'orders-payments', enabled: true });
    const ended = simulation.advanceTo(10_000);

    expect(ended.metrics.mitigationCostMs).toBe(72_000);
    expect(ended.activeMitigationCost).toBe(18);
  });
});
```

Create `share.spec.ts`:

```ts
import { createChallengeUrl, createShareSummary, parseChallengeQuery } from '../share';

const score = {
  score: 82,
  completionRate: 0.91,
  p95SuccessfulLatencyMs: 930,
  averageMitigationCost: 12,
  efficiency: 0.8,
  successfulCheckouts: 91,
  admittedCheckouts: 100,
  seed: 'black-friday-v1',
  version: 1,
};

describe('challenge sharing', () => {
  it('canonicalizes invalid query parameters', () => {
    expect(parseChallengeQuery('?challenge=other&seed=wrong&v=99')).toEqual({
      challenge: 'black-friday', seed: 'black-friday-v1', version: 1, valid: false,
    });
    expect(parseChallengeQuery('?challenge=black-friday&seed=black-friday-v1&v=1').valid).toBe(true);
  });

  it('shares a canonical URL and summary without embedding a claimed score', () => {
    const url = createChallengeUrl('https://nauilabs.example/faultline');
    const summary = createShareSummary(score, url);
    expect(url).toBe('https://nauilabs.example/faultline?challenge=black-friday&seed=black-friday-v1&v=1');
    expect(summary).toContain('82/100');
    expect(summary).toContain('91% completion');
    expect(summary).toContain('p95 latency: 930ms');
    expect(summary).toContain(url);
    expect(new URL(url).searchParams.has('score')).toBe(false);
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because the challenge modules do not exist and cost integration is incomplete.

- [ ] **Step 2: Implement exact scoring and cost accounting**

Create `score.ts`:

```ts
import type { SimulationMetrics } from '../simulation/types';

export interface ChallengeScore {
  score: number;
  completionRate: number;
  p95SuccessfulLatencyMs: number | null;
  averageMitigationCost: number;
  efficiency: number;
  successfulCheckouts: number;
  admittedCheckouts: number;
  seed: string;
  version: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export function nearestRankPercentile(values: readonly number[], percentile: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.max(0, Math.ceil(percentile * sorted.length) - 1)];
}

export function calculateChallengeScore(
  metrics: Pick<SimulationMetrics,
    'admittedCheckouts' | 'successfulCheckouts' | 'successfulLatenciesMs' | 'mitigationCostMs'>,
  durationMs: number,
  seed = 'black-friday-v1',
  version = 1,
): ChallengeScore {
  const completionRate = metrics.admittedCheckouts
    ? metrics.successfulCheckouts / metrics.admittedCheckouts
    : 0;
  const p95SuccessfulLatencyMs = nearestRankPercentile(metrics.successfulLatenciesMs, 0.95);
  const latency = p95SuccessfulLatencyMs === null
    ? 0
    : clamp((2_000 - p95SuccessfulLatencyMs) / 1_200);
  const averageMitigationCost = metrics.mitigationCostMs / durationMs;
  const efficiency = 1 - Math.min(averageMitigationCost / 60, 1);
  return {
    score: Math.round(70 * completionRate + 20 * latency + 10 * efficiency),
    completionRate,
    p95SuccessfulLatencyMs,
    averageMitigationCost,
    efficiency,
    successfulCheckouts: metrics.successfulCheckouts,
    admittedCheckouts: metrics.admittedCheckouts,
    seed,
    version,
  };
}
```

In `engine.ts`, `accrueMitigationCost(timeMs)` adds `(timeMs - metrics.lastCostTimeMs) * activeMitigationCost`, then updates `lastCostTimeMs`. It runs both before each event mutation and when advancing to the final target, so enabling a mitigation at 2 seconds charges it only from 2 seconds onward. Calculate active cost as:

```ts
const replicaCount = Object.values(services).filter((service) => service.instances.length === 2).length;
const retryCount = Object.values(retries).filter(Boolean).length;
const breakerCount = Object.values(breakersEnabled).filter(Boolean).length;
activeMitigationCost =
  replicaCount * MITIGATION_COSTS.replica +
  (cacheEnabled ? MITIGATION_COSTS.cache : 0) +
  breakerCount * MITIGATION_COSTS.breaker +
  retryCount * MITIGATION_COSTS.retries;
```

At scenario end, accrue exactly through `durationMs`, set `running` and `ended` correctly, and do not process later arrivals or completions. Record a `challenge` event at construction time announcing the fixed-seed start and another at `durationMs` announcing completion; these are the only timer-related live-log entries. The score is calculated only from that ended snapshot.

- [ ] **Step 3: Implement canonical challenge query and text formatting**

Create `share.ts`:

```ts
import type { ChallengeScore } from './score';

export interface ChallengeQuery {
  challenge: 'black-friday';
  seed: 'black-friday-v1';
  version: 1;
  valid: boolean;
}

export function parseChallengeQuery(search: string): ChallengeQuery {
  const parameters = new URLSearchParams(search);
  const valid = parameters.get('challenge') === 'black-friday'
    && parameters.get('seed') === 'black-friday-v1'
    && parameters.get('v') === '1';
  return { challenge: 'black-friday', seed: 'black-friday-v1', version: 1, valid };
}

export function createChallengeUrl(originAndPath: string): string {
  const url = new URL(originAndPath);
  url.search = '';
  url.hash = '';
  url.searchParams.set('challenge', 'black-friday');
  url.searchParams.set('seed', 'black-friday-v1');
  url.searchParams.set('v', '1');
  return url.toString();
}

export function createShareSummary(score: ChallengeScore, challengeUrl: string): string {
  const p95 = score.p95SuccessfulLatencyMs === null ? 'n/a' : `${score.p95SuccessfulLatencyMs}ms`;
  return [
    `Faultline — Survive Black Friday: ${score.score}/100`,
    `${Math.round(score.completionRate * 100)}% completion (${score.successfulCheckouts}/${score.admittedCheckouts})`,
    `p95 latency: ${p95}`,
    `Seed: ${score.seed} · Scenario version: ${score.version}`,
    challengeUrl,
  ].join('\n');
}
```

`parseChallengeQuery` always supplies the canonical values for the run; `valid` controls a small explanatory message. Sharing always generates a fresh canonical URL and never reads a claimed score from the query string.

- [ ] **Step 4: Verify and commit challenge logic**

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
```

Expected: incident timing, 90-second end, percentile, zero cases, score bounds, integrated cost, canonical query, and summary tests PASS.

```bash
git add apps/web/faultline/src/challenge apps/web/faultline/src/simulation
git commit -m "feat(faultline): add scored Black Friday challenge"
```

---

### Task 8: Add the wall-clock controller and React snapshot binding

**Files:**
- Create: `apps/web/faultline/src/controller/simulation-controller.ts`
- Create: `apps/web/faultline/src/hooks/use-simulation.ts`
- Test: `apps/web/faultline/src/controller/__tests__/simulation-controller.spec.ts`

**Interfaces:**
- Consumes: `createSimulation`, `BASE_CONFIG`, `BLACK_FRIDAY_CONFIG`, `SimulationAction`, and immutable simulation snapshots.
- Produces: `SimulationController`, `ControllerDriver`, `ControllerSnapshot`, and `useSimulation(controller)` for the app.

- [ ] **Step 1: Write failing frame, visibility, reset, and failure tests**

Create `simulation-controller.spec.ts` with a manual driver that stores exactly one scheduled callback:

```ts
import { BASE_CONFIG, BLACK_FRIDAY_CONFIG } from '../../simulation/config';
import type { ScenarioConfig, Simulation } from '../../simulation/types';
import { createSimulation } from '../../simulation/engine';
import { SimulationController, type ControllerDriver } from '../simulation-controller';

class ManualDriver implements ControllerDriver {
  private callback: ((timeMs: number) => void) | null = null;
  private visibilityListener: ((hidden: boolean) => void) | null = null;

  requestFrame(callback: (timeMs: number) => void): number {
    this.callback = callback;
    return 1;
  }
  cancelFrame(): void { this.callback = null; }
  subscribeVisibility(listener: (hidden: boolean) => void): () => void {
    this.visibilityListener = listener;
    return () => { this.visibilityListener = null; };
  }
  frame(timeMs: number): void {
    const callback = this.callback;
    this.callback = null;
    callback?.(timeMs);
  }
  setHidden(hidden: boolean): void { this.visibilityListener?.(hidden); }
}

describe('SimulationController', () => {
  it('advances by wall-clock deltas independently of frame partitioning', () => {
    const firstDriver = new ManualDriver();
    const secondDriver = new ManualDriver();
    const first = new SimulationController(firstDriver);
    const second = new SimulationController(secondDriver);

    firstDriver.frame(1_000);
    firstDriver.frame(1_100);
    secondDriver.frame(1_000);
    secondDriver.frame(1_050);
    secondDriver.frame(1_100);
    expect(first.getSnapshot().simulation).toEqual(second.getSnapshot().simulation);
  });

  it('pauses and resumes without wall-clock catch-up after a hidden tab', () => {
    const driver = new ManualDriver();
    const controller = new SimulationController(driver);
    driver.frame(1_000);
    driver.frame(1_100);
    controller.pause();
    expect(controller.getSnapshot().simulation.timeMs).toBe(100);
    expect(controller.getSnapshot().paused).toBe(true);

    controller.resume();
    driver.setHidden(true);
    driver.frame(5_000);
    driver.setHidden(false);
    driver.frame(9_000);
    expect(controller.getSnapshot().simulation.timeMs).toBe(100);
    driver.frame(9_016);
    expect(controller.getSnapshot().simulation.timeMs).toBe(116);
  });

  it('resets to exact free-play and challenge configurations', () => {
    const driver = new ManualDriver();
    const controller = new SimulationController(driver);
    controller.startChallenge();
    expect(controller.getSnapshot().mode).toBe('challenge');
    controller.reset();
    expect(controller.getSnapshot().simulation.timeMs).toBe(0);
    expect(controller.getSnapshot().simulation.ended).toBe(false);
    controller.startFreePlay();
    expect(controller.getSnapshot().mode).toBe('free-play');
  });

  it('preserves the last valid snapshot after a model invariant failure', () => {
    const driver = new ManualDriver();
    const factory = (config: ScenarioConfig): Simulation => {
      const simulation = createSimulation(config);
      return {
        ...simulation,
        advanceTo(timeMs: number) {
          if (timeMs > 100) throw new Error('Invariant: negative capacity.');
          return simulation.advanceTo(timeMs);
        },
      };
    };
    const controller = new SimulationController(driver, factory);
    driver.frame(0);
    driver.frame(100);
    const valid = controller.getSnapshot().simulation;
    driver.frame(101);

    expect(controller.getSnapshot().error).toBe('Invariant: negative capacity.');
    expect(controller.getSnapshot().simulation).toEqual(valid);
    expect(controller.getSnapshot().paused).toBe(true);
    controller.reset();
    expect(controller.getSnapshot().error).toBeNull();
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because the controller and hook do not exist.

- [ ] **Step 2: Implement the controller with injectable browser scheduling**

Create `simulation-controller.ts` with these public contracts:

```ts
import { BASE_CONFIG, BLACK_FRIDAY_CONFIG } from '../simulation/config';
import { createSimulation } from '../simulation/engine';
import type { ScenarioConfig, Simulation, SimulationAction, SimulationSnapshot } from '../simulation/types';

export interface ControllerDriver {
  requestFrame(callback: (timeMs: number) => void): number;
  cancelFrame(handle: number): void;
  subscribeVisibility(listener: (hidden: boolean) => void): () => void;
}

export interface ControllerSnapshot {
  simulation: SimulationSnapshot;
  mode: 'free-play' | 'challenge';
  paused: boolean;
  error: string | null;
}

export type SimulationFactory = (config: ScenarioConfig) => Simulation;
```

Implement `SimulationController` with a `listeners` set, cached `snapshot`, `lastWallTimeMs: number | null`, `frameHandle: number | null`, `hidden` flag, and `unsubscribeVisibility`. Bind `subscribe`, `getSnapshot`, `dispatch`, `pause`, `resume`, `reset`, `startChallenge`, and `startFreePlay` as arrow properties so they can be passed directly to React.

The browser adapter is:

```ts
export const browserDriver: ControllerDriver = {
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
  subscribeVisibility: (listener) => {
    const onVisibility = () => listener(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  },
};
```

The constructor defaults to `browserDriver` and `createSimulation`, creates the free-play engine, subscribes to visibility, and schedules the first frame. Use this frame algorithm:

```ts
private readonly onFrame = (wallTimeMs: number): void => {
  this.frameHandle = null;
  if (this.snapshot.paused || this.hidden || this.snapshot.simulation.ended) return;
  const delta = this.lastWallTimeMs === null ? 0 : Math.max(0, wallTimeMs - this.lastWallTimeMs);
  this.lastWallTimeMs = wallTimeMs;
  try {
    const next = this.engine.advanceTo(this.snapshot.simulation.timeMs + delta);
    this.publish({ ...this.snapshot, simulation: next });
  } catch (error) {
    this.publish({
      ...this.snapshot,
      paused: true,
      error: error instanceof Error ? error.message : String(error),
    });
    return;
  }
  this.scheduleFrame();
};
```

`publish` replaces the cached object once and notifies listeners only after a successful state change. `pause` cancels the scheduled frame, sets `lastWallTimeMs` to null, and publishes `{paused: true, simulation: {...simulation, running: false}}`. `resume` sets paused false, publishes the stored simulation with `running: !ended`, clears wall time, and schedules one frame. On hidden, cancel the frame and clear wall time; on visible, clear wall time again and schedule only if running. No hidden elapsed duration is added.

`dispatch(action)` is ignored while paused, hidden, errored, or ended; otherwise it calls the engine at the current simulation timestamp and publishes the returned snapshot. Timestamped action order is therefore event-queue order at the current integer millisecond. `reset()` creates a new engine using the current mode's config and clears pause, error, wall time, and selection-independent controller state. `startChallenge()` selects `BLACK_FRIDAY_CONFIG` then resets; `startFreePlay()` selects `BASE_CONFIG` then resets. `destroy()` cancels frames, unsubscribes visibility, and clears listeners.

- [ ] **Step 3: Bind snapshots and actions with `useSyncExternalStore`**

Create `use-simulation.ts`:

```ts
import { useMemo, useSyncExternalStore } from 'react';
import type { SimulationController } from '../controller/simulation-controller';

export function useSimulation(controller: SimulationController) {
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const actions = useMemo(() => ({
    dispatch: controller.dispatch,
    pause: controller.pause,
    resume: controller.resume,
    reset: controller.reset,
    startChallenge: controller.startChallenge,
    startFreePlay: controller.startFreePlay,
  }), [controller]);
  return { snapshot, actions };
}
```

Keep controller instances stable in `App`; do not construct one during each render. The controller owns browser scheduling and the hook only reads snapshots and binds actions.

- [ ] **Step 4: Verify and commit the controller**

Run `bun nx test @nauilabs/faultline` and `bun nx typecheck @nauilabs/faultline`; expected PASS.

```bash
git add apps/web/faultline/src/controller apps/web/faultline/src/hooks
git commit -m "feat(faultline): add deterministic browser controller"
```

---

### Task 9: Build the accessible Living System Exhibit and bounded request renderer

**Files:**
- Create: `apps/web/faultline/src/components/service-pictograms.tsx`
- Create: `apps/web/faultline/src/components/system-diagram.tsx`
- Create: `apps/web/faultline/src/components/request-aggregation.ts`
- Create: `apps/web/faultline/src/components/request-canvas.tsx`
- Create: `apps/web/faultline/src/components/service-inspector.tsx`
- Create: `apps/web/faultline/src/components/event-log.tsx`
- Create: `apps/web/faultline/src/components/challenge-slab.tsx`
- Modify: `apps/web/faultline/src/styles.css`
- Test: `apps/web/faultline/src/components/__tests__/request-aggregation.spec.ts`
- Test: `apps/web/faultline/src/components/__tests__/system-diagram.spec.tsx`
- Test: `apps/web/faultline/src/components/__tests__/service-inspector.spec.tsx`
- Test: `apps/web/faultline/src/components/__tests__/request-canvas.spec.tsx`

**Interfaces:**
- Consumes: `ControllerSnapshot`, `SimulationAction`, `ChallengeScore`, `ServiceId`, `EdgeId`, and the approved visual-world contract.
- Produces: selectable service plaques, exact accessible controls and values, a maximum request-glyph budget, no-canvas/reduced-motion alternatives, significant-event feedback, and full-width challenge/result slabs.

- [ ] **Step 1: Load the frontend craft requirements and write failing aggregation tests**

Invoke the `impeccable` skill and load its `reference/craft-floor.md` before editing the UI. Apply its craft-floor checks throughout this task and retain the existing direction contract in `index.html`.

Create `request-aggregation.spec.ts`:

```ts
import { aggregateRequests } from '../request-aggregation';
import type { RequestSnapshot } from '../../simulation/types';

const requests: RequestSnapshot[] = Array.from({ length: 200 }, (_, id) => ({
  id,
  idempotencyKey: `checkout-${id}`,
  kind: 'checkout',
  serviceId: 'payments',
  edgeId: 'orders-payments',
  status: id % 2 ? 'processing' : 'waiting',
  attempt: 1,
  progress: (id % 10) / 10,
  failureReason: null,
  totalLatencyMs: null,
  attemptedStages: ['gateway', 'orders', 'payments'],
}));

describe('aggregateRequests', () => {
  it('never exceeds its budget or loses request counts', () => {
    const glyphs = aggregateRequests(requests, 12);
    expect(glyphs.length).toBeLessThanOrEqual(12);
    expect(glyphs.reduce((total, glyph) => total + glyph.count, 0)).toBe(200);
  });

  it('uses stable edge, status, and progress-bucket groups', () => {
    expect(aggregateRequests(requests, 96)).toEqual(aggregateRequests(requests, 96));
    expect(aggregateRequests(requests, 96)[0].count).toBeGreaterThan(1);
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because aggregation does not exist.

- [ ] **Step 2: Implement lossless bounded aggregation**

Create `request-aggregation.ts`:

```ts
import type { EdgeId, RequestSnapshot, RequestStatus } from '../simulation/types';

export interface RequestGlyph {
  key: string;
  edgeId: EdgeId | 'entry';
  status: RequestStatus;
  count: number;
  progress: number;
}

type GlyphRequest = Pick<RequestSnapshot, 'edgeId' | 'status' | 'progress'>;

function combine(requests: readonly GlyphRequest[], detail: 'bucket' | 'status' | 'edge' | 'all'): RequestGlyph[] {
  const groups = new Map<string, { requests: GlyphRequest[]; progressTotal: number }>();
  for (const request of requests) {
    const edgeId = request.edgeId ?? 'entry';
    const bucket = Math.min(9, Math.max(0, Math.floor(request.progress * 10)));
    const key = detail === 'bucket' ? `${edgeId}:${request.status}:${bucket}`
      : detail === 'status' ? `${edgeId}:${request.status}`
        : detail === 'edge' ? edgeId : 'all';
    const group = groups.get(key) ?? { requests: [], progressTotal: 0 };
    group.requests.push(request);
    group.progressTotal += request.progress;
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, group]) => ({
    key,
    edgeId: group.requests[0].edgeId ?? 'entry',
    status: group.requests[0].status,
    count: group.requests.length,
    progress: group.progressTotal / group.requests.length,
  }));
}

export function aggregateRequests(requests: readonly RequestSnapshot[], budget = 96): RequestGlyph[] {
  if (!Number.isInteger(budget) || budget < 1) throw new Error('Glyph budget must be a positive integer.');
  let glyphs = combine(requests, 'bucket');
  if (glyphs.length > budget) glyphs = combine(requests, 'status');
  if (glyphs.length > budget) glyphs = combine(requests, 'edge');
  if (glyphs.length > budget) glyphs = combine(requests, 'all');
  return glyphs;
}
```

For the final `all` group, use `edgeId: 'entry'` and status `waiting` if the source array is empty; nonempty mixed groups retain the first request's lane only as a drawing anchor while their label always includes the total count. The default budget cannot exceed 96; coarse fallback ordering is deterministic because requests are sorted by id before grouping.

- [ ] **Step 3: Write failing keyboard, disabled-reason, and fallback component tests**

Use a snapshot factory that begins with `createSimulation(BASE_CONFIG).getSnapshot()` and overrides only the state under test. Create `system-diagram.spec.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { SystemDiagram } from '../system-diagram';
import { createSimulation } from '../../simulation/engine';

it('selects a service by keyboard and exposes its health in the accessible name', () => {
  const onSelect = vi.fn();
  render(<SystemDiagram snapshot={createSimulation().getSnapshot()} selectedId="gateway" highlightedEdge={null} onSelect={onSelect} />);
  const orders = screen.getByRole('button', { name: 'Orders, healthy' });
  fireEvent.keyDown(orders, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith('orders');
});
```

Create `service-inspector.spec.tsx`:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { ServiceInspector } from '../service-inspector';
import { createSimulation } from '../../simulation/engine';

it('dispatches a crash and explains inapplicable controls', () => {
  const dispatch = vi.fn();
  render(<ServiceInspector snapshot={createSimulation().getSnapshot()} selectedId="gateway" paused={false} dispatch={dispatch} onHighlightEdge={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Crash gateway-0' }));
  expect(dispatch).toHaveBeenCalledWith({ type: 'crash-instance', serviceId: 'gateway', instanceId: 'gateway-0' });
  expect(screen.getByRole('button', { name: 'Add product cache' })).toHaveProperty('disabled', true);
  expect(screen.getByText('Cache applies only to Orders → Database reads.')).toBeTruthy();
});

it('disables every mutation while paused with a visible reason', () => {
  render(<ServiceInspector snapshot={createSimulation().getSnapshot()} selectedId="orders" paused={true} dispatch={vi.fn()} onHighlightEdge={vi.fn()} />);
  expect(screen.getAllByText('Resume the simulation to change the system.').length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: 'Slow Orders' })).toHaveProperty('disabled', true);
});
```

Create `request-canvas.spec.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { RequestCanvas } from '../request-canvas';
import { createSimulation } from '../../simulation/engine';

it('renders static request counts when canvas is unavailable', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const requests = Array.from({ length: 3 }, (_, id) => ({
    id, idempotencyKey: `checkout-${id}`, kind: 'checkout' as const,
    serviceId: 'orders' as const, edgeId: 'gateway-orders' as const,
    status: 'processing' as const, attempt: 1, progress: 0.5,
    failureReason: null, totalLatencyMs: null, attemptedStages: ['gateway' as const, 'orders' as const],
  }));
  render(<RequestCanvas requests={requests} running={true} />);
  expect(screen.getByRole('list', { name: 'Request flow counts' })).toBeTruthy();
  expect(screen.getByText('3 requests on Gateway → Orders')).toBeTruthy();
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because the components do not exist.

- [ ] **Step 4: Implement semantic topology, pictograms, and exact inspector controls**

Define these component props:

```ts
interface SystemDiagramProps {
  snapshot: SimulationSnapshot;
  selectedId: ServiceId;
  highlightedEdge: EdgeId | null;
  onSelect(serviceId: ServiceId): void;
}

interface ServiceInspectorProps {
  snapshot: SimulationSnapshot;
  selectedId: ServiceId;
  paused: boolean;
  dispatch(action: SimulationAction): void;
  onHighlightEdge(edgeId: EdgeId | null): void;
}
```

In `service-pictograms.tsx`, draw five local SVG pictograms with `viewBox="0 0 64 64"`, `aria-hidden="true"`, `currentColor`, and simple cut-paper shapes: arch for Gateway, stacked order slips for Orders, authorization seal for Payments, database cylinder for Database, and three queued message bars for Queue. Health icons are separate labeled SVG shapes: check for healthy, slash-triangle for degraded, and octagon for down.

In `system-diagram.tsx`, render a semantic `<section aria-label="Live shop topology">` containing an absolutely positioned SVG connector layer and native service buttons. Use fixed `EDGE_PATHS` for the five dependency routes, arrows pointing caller to dependency, and `vector-effect="non-scaling-stroke"`. A highlighted route receives a yellow under-stroke and an accessible route caption in the inspector. Failure routes use coral plus a dashed pattern; healthy routes use ink. Service buttons use fixed Tailwind position classes in a `min-w-0` relative diagram with `aspect-[5/4] sm:aspect-[2/1]`; below `sm`, arrange Gateway, Orders, Payments in the first row and Database, Queue in the second. Do not use inline position styles or allow horizontal page overflow.

Each plaque is a `<button type="button" aria-pressed={selected} aria-label={`${label}, ${health}`}>`. Handle Enter and Space in `onKeyDown` for deterministic keyboard selection, retain native click behavior, give the selected plaque `bg-fault-yellow border-4`, and show the service pictogram, health icon/text, queue depth, and instance count. Ambient updates must not move or remount the focused plaque; keys are stable service ids. Add `RequestCanvas` as a pointer-events-none supplementary layer.

In `service-inspector.tsx`, render the selected service name, labeled health, `completed` throughput count, `queueDepth`, `latencyMs`, Queue `fulfillmentLagMs` when applicable, and every instance's `id`, crash state, `inFlight`, and `completed`. Use two visible sections titled `Break it` and `Add a fix`.

Break-it controls are `Crash ${instance.id}` per non-crashed instance, `Slow ${label}`/`Remove slowdown`, `Flood ${label}`/`Stop flood`, and `Restore ${label}`. Restore dispatches `restore-service`, which also stops that service's flood. Disable restore when healthy and not flooded with `Service is already healthy.`; disable duplicate crash/slow/flood actions and explain their active state.

Add-fix controls map selected dependency services to incoming edges:

```ts
const INCOMING_EDGES: Record<ServiceId, EdgeId[]> = {
  gateway: [],
  orders: ['gateway-orders'],
  payments: ['orders-payments'],
  database: ['orders-database', 'payments-database'],
  queue: ['orders-queue'],
};
```

For every incoming edge, show retries and breaker toggles labeled with caller and dependency, `onFocus`/`onMouseEnter` highlighting and `onBlur`/`onMouseLeave` clearing. `orders-database` and `payments-database` remain independent breaker/retry configurations. `Add product cache`/`Remove product cache` appears only enabled for Database; elsewhere its visible reason is exactly `Cache applies only to Orders → Database reads.` `Add replica`/`Remove replica` applies to every service, with `Base instance cannot be removed.` when only `${serviceId}-0` exists and `Replica already added.` when appropriate. Show active cost beside each mitigation. While paused, disable all mutations and repeat `Resume the simulation to change the system.` beside each control group; the selected metrics and topology remain readable.

Use `@nauilabs/ui/components/button` for buttons, native disabled attributes, `aria-describedby` pointing to the visible reason, and `min-h-11 min-w-11` targets. Keep explanatory copy adjacent to the relevant action rather than in a tutorial modal.

- [ ] **Step 5: Implement bounded canvas, reduced motion, and static fallback**

Define `RequestCanvasProps` as `{ requests: RequestSnapshot[]; running: boolean }`. On mount, obtain a 2D context inside `try/catch`, observe container size with `ResizeObserver`, and scale backing dimensions by `devicePixelRatio`. Draw only when `running`, visible in the viewport, motion is allowed, and a context exists. Use `IntersectionObserver` to suspend off-screen drawing, `matchMedia('(prefers-reduced-motion: reduce)')` for motion preference, and clean up every observer/listener on unmount.

Call `aggregateRequests(requests, 96)` for every drawn snapshot. Draw a small repeated cart/group glyph at the interpolated fixed endpoints for its edge and average progress; draw count text whenever `count > 1`. Cap loop iterations at 96 regardless of engine request count. Drawing reads snapshot data only and never schedules simulation events. The `running` prop is false on pause, hidden-tab suspension, and model error.

When reduced motion is requested, context creation fails, or canvas is unsupported, hide the canvas and render the same aggregates as static SVG cart/count marks plus a visible `<ul aria-label="Request flow counts">`. Label nonempty groups with edge names such as `3 requests on Gateway → Orders`; use the `entry` label `Checkout arrivals`. Exact metrics remain in the inspector, and fallback rendering has no animation loop.

- [ ] **Step 6: Implement the significant-event log and challenge/result slab**

`EventLog` accepts `events: EventRecord[]`, renders the latest 12 in reverse chronological order with `role="log" aria-live="polite" aria-relevant="additions"`, and formats timestamps as `mm:ss`. Each item includes its kind and causal message. Do not add per-request arrivals, completions, animation ticks, or metric updates to this log.

`ChallengeSlab` props are:

```ts
interface ChallengeSlabProps {
  mode: 'free-play' | 'challenge';
  snapshot: SimulationSnapshot;
  score: ChallengeScore | null;
  onStart(): void;
  onReset(): void;
}
```

In free play, render `Survive Black Friday`, the 90-second duration, fixed seed/version, published waves, and a timeline naming `00:25 Payments slowdown` and `00:55 Queue outage`. While running, show elapsed/remaining simulated time, live successful/admitted completion, active mitigation cost, and both announced incidents. At end, show the total and all formula components, successful/admitted counts, p95 or `n/a`, average mitigation cost, seed, version, and `Run challenge again`. Use a full-width yellow/cobalt/ink typographic slab, never a floating result card. On phone, keep the primary action sticky at the bottom without obscuring focused controls; add bottom padding to the app equal to the slab's reserved space.

- [ ] **Step 7: Verify and commit the exhibit components**

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
bun nx lint @nauilabs/faultline
```

Expected: all component and prior simulation tests PASS. Also inspect the source for inline `style=` usage and component stylesheets; neither is allowed.

```bash
git add apps/web/faultline/src/components apps/web/faultline/src/styles.css
git commit -m "feat(faultline): build accessible living-system exhibit"
```

---

### Task 10: Integrate the app, sharing, recovery, and final delivery verification

**Files:**
- Modify: `apps/web/faultline/src/app/app.tsx`
- Modify: `apps/web/faultline/src/app/app.test.tsx`
- Create: `apps/web/faultline/src/challenge/browser-share.ts`
- Test: `apps/web/faultline/src/challenge/__tests__/browser-share.spec.ts`
- Create after rendered review: `apps/web/faultline/DESIGN.md`
- Create after rendered review: `apps/web/faultline/.impeccable/design.json`
- Create verification captures: `apps/web/faultline/.impeccable/desktop.png`, `phone.png`, and `result.png`
- Create from verified results: `apps/web/faultline/.impeccable/pr-body.md`

**Interfaces:**
- Consumes: all controller, simulation, challenge, and exhibit component interfaces from Tasks 1–9.
- Produces: the complete single-screen app, native/clipboard/selectable sharing, invariant-error recovery, verified production build, design record, and delivery-ready branch.

- [ ] **Step 1: Extract the manual controller driver and write failing integration tests**

Move `ManualDriver` from Task 8's controller spec into `src/controller/__tests__/manual-driver.ts`, export it, and import it in both test suites. It is test code only and must not be imported by production modules.

Replace `app.test.tsx` with integration coverage:

```tsx
import { act } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './app';
import { SimulationController } from '../controller/simulation-controller';
import { ManualDriver } from '../controller/__tests__/manual-driver';

function setup() {
  const driver = new ManualDriver();
  const controller = new SimulationController(driver);
  render(<App controller={controller} />);
  return { driver, controller };
}

describe('Faultline integration', () => {
  it('selects with the keyboard and completes a break/fix/recovery flow', () => {
    const { driver } = setup();
    const payments = screen.getByRole('button', { name: 'Payments, healthy' });
    fireEvent.keyDown(payments, { key: 'Enter' });
    expect(screen.getByRole('heading', { name: 'Payments inspector' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Crash payments-0' }));
    expect(screen.getByText(/Payments stopped/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add replica' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Payments' }));
    act(() => { driver.frame(0); driver.frame(1_000); });
    expect(screen.getByRole('button', { name: 'Payments, healthy' })).toBeTruthy();
  });

  it('runs the full 90-second challenge and shows a transparent result', () => {
    const { driver } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Survive Black Friday' }));
    act(() => { driver.frame(0); driver.frame(25_000); });
    fireEvent.click(screen.getByRole('button', { name: 'Payments, degraded' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Payments' }));
    act(() => { driver.frame(55_000); });
    fireEvent.click(screen.getByRole('button', { name: 'Queue, down' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore Queue' }));
    act(() => { driver.frame(90_000); });

    expect(screen.getByRole('heading', { name: 'Black Friday result' })).toBeTruthy();
    expect(screen.getByText(/Scenario version: 1/)).toBeTruthy();
    expect(screen.getByText(/Seed: black-friday-v1/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share result' })).toBeTruthy();
  });

  it('shows selectable summary text when native share and clipboard are unavailable', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const { driver } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Survive Black Friday' }));
    act(() => { driver.frame(0); driver.frame(90_000); });
    fireEvent.click(await screen.findByRole('button', { name: 'Share result' }));

    const summary = await screen.findByRole('textbox', { name: 'Selectable share summary' });
    expect(summary).toHaveProperty('readOnly', true);
    expect((summary as HTMLTextAreaElement).value).toContain('black-friday-v1');
  });
});
```

Create `browser-share.spec.ts`:

```ts
import { shareChallenge } from '../browser-share';

describe('shareChallenge', () => {
  afterEach(() => vi.restoreAllMocks());

  it('uses the native share sheet first', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    expect(await shareChallenge('result text')).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: 'Faultline — Survive Black Friday', text: 'result text' });
  });

  it('copies only after native sharing is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    expect(await shareChallenge('result text')).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('result text');
  });

  it('returns selectable when both routes fail and cancelled when the visitor dismisses share', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    expect(await shareChallenge('result text')).toBe('selectable');

    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError')), configurable: true,
    });
    expect(await shareChallenge('result text')).toBe('cancelled');
  });
});
```

Run `bun nx test @nauilabs/faultline`; expected FAIL because composition and the browser-share adapter are incomplete.

- [ ] **Step 2: Implement the browser-share adapter with an explicit user-action boundary**

Create `browser-share.ts`:

```ts
export type ShareOutcome = 'shared' | 'copied' | 'selectable' | 'cancelled';

async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export async function shareChallenge(text: string): Promise<ShareOutcome> {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Faultline — Survive Black Friday', text });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(text)) ? 'copied' : 'selectable';
}
```

Call this function only from the Share result click handler. Do not call share or clipboard APIs on challenge completion, page load, or query parsing.

- [ ] **Step 3: Compose the complete app and all recovery states**

Export `interface AppProps { controller?: SimulationController }` and keep a default export. Create an owned controller once with `useState` when none is supplied; use the supplied controller in integration tests. Destroy only the owned controller on unmount. Call `useSimulation(controller)` and derive the score only when `mode === 'challenge'`, `simulation.ended` is true, and `error` is null:

```ts
const score = isEndedChallenge
  ? calculateChallengeScore(
      simulation.metrics,
      BLACK_FRIDAY_CONFIG.durationMs!,
      BLACK_FRIDAY_CONFIG.seed,
      BLACK_FRIDAY_CONFIG.version,
    )
  : null;
```

Keep local state only for `selectedId` (initial `gateway`), whether the invitation has been dismissed, `highlightedEdge`, optional share summary, share-status message, and whether the loaded challenge query was invalid. No request state, metrics, health, or scoring state belongs in React.

Compose in this order:

1. Cobalt masthead with the wordmark, tagline, overall health label/icon, Pause/Resume, and Reset.
2. The invitation `Select a service. Break something.` until the first selection.
3. `SystemDiagram` and `ServiceInspector` in the exhibit layout, with inspector inline below the diagram on phone.
4. `EventLog` with significant simulation events.
5. Full-width `ChallengeSlab` and, after an ended challenge, its `Share result` action.

On selection, update the id and dismiss the invitation without changing simulation time. Reset clears selection, highlight, share messages, and query notice, then calls the controller reset for the current mode. Starting or rerunning the challenge parses `window.location.search` with `parseChallengeQuery`, displays `Invalid challenge parameters were replaced with the canonical Black Friday scenario.` when invalid, clears previous results, and starts the canonical fixed config. The URL used for sharing is always `createChallengeUrl(`${window.location.origin}${window.location.pathname}`)`.

`handleShare` creates the summary from the ended score and canonical URL, awaits `shareChallenge`, and handles outcomes as follows: `shared` → `Share sheet opened.`, `copied` → `Result copied to clipboard.`, `cancelled` → `Sharing cancelled.`, and `selectable` → render a labeled readonly `<textarea aria-label="Selectable share summary">` containing the full summary and focus/select it. Do not copy automatically after a user-cancelled native share.

When `snapshot.error` is non-null, stop mutation controls and challenge scoring, preserve and display the last valid diagram/inspector values, and render `role="alert"` with `Simulation stopped: ${error}` plus `Reset simulation`. The reset action constructs the full initial engine state. Do not render a partial score or Share result action in this state.

Overall health is `down` if any service is down, otherwise `degraded` if any service is degraded, otherwise `healthy`. Pause freezes both controller snapshots and request drawing; Resume continues from the stored simulation millisecond. Add `overflow-x-hidden` only at the page wrapper after fixing actual overflowing content, not as a substitute for a responsive topology.

- [ ] **Step 4: Run the complete automated verification gate**

```bash
bun nx test @nauilabs/faultline
bun nx typecheck @nauilabs/faultline
bun nx lint @nauilabs/faultline
bun nx build @nauilabs/faultline
bun nx affected --targets=test,typecheck,lint,build
```

Expected: every command PASS. Use the `Grep` tool to confirm `171a2270` in `apps/web/faultline/dist/index.html`, inspect the production bundle for locally bundled font files, and check `git status` for generated files that do not belong in the delivery. Remove only run-created logs or temporary output.

- [ ] **Step 5: Verify real desktop and phone browser sessions**

Start the development server with a background Bash task:

```bash
bun nx serve @nauilabs/faultline
```

Invoke the `paradev-browser` skill, open `http://localhost:4211`, and perform the complete rendered verification:

- At a 1440×900 desktop viewport, confirm the cobalt masthead, complete five-service exhibit, yellow selected inspector, event log, and full-width challenge slab match the approved world. Confirm bundled fonts load without external font requests.
- Select Payments with keyboard only, crash it, observe real failed checkouts and the causal event, add a replica, restore it, and observe successful recovery. Pause and verify both values and glyphs freeze; resume without a traffic burst; reset to the exact healthy initial state.
- Enable floods and retries under load, verify queue/backpressure changes and labeled aggregate glyphs, and confirm no unbounded request DOM or canvas loop. Check the browser console for runtime errors.
- Emulate reduced motion and verify static request counts with no traveling glyphs. In a separate load, make 2D context creation return null and verify the visible static SVG/count fallback and working controls.
- Run the complete 90-second Black Friday challenge through the real UI, restore Payments and Queue after their announcements, verify the ended score and every component, and exercise Share result. Confirm the shared URL has exactly the canonical challenge parameters and no score.
- Repeat free-play break/fix and a complete challenge at 390×844, then inspect at 320px width. Verify the two-row topology, inline inspector, sticky challenge action, at least 44px targets, keyboard focus visibility, selectable fallback summary, and `document.documentElement.scrollWidth <= window.innerWidth`.
- Capture `.impeccable/desktop.png`, `.impeccable/phone.png`, and `.impeccable/result.png` from the verified rendered states.

Stop the development server after the checks. Build and start production preview as a background Bash task with `bun nx preview @nauilabs/faultline`, open `http://localhost:4311`, repeat a smoke break/fix and challenge-result check, confirm the direction comment and local fonts in the built page, then stop preview.

- [ ] **Step 6: Run one detector pass and a fresh finish review**

Invoke `impeccable` and run its detector exactly once against the finished app, following the loaded skill's command and output schema. Resolve actionable findings that fall within the approved world without changing the selected direction. Record the actual detector verdict in the design record.

Dispatch a fresh `coder` subagent for read-only finish review. Give it the spec at `docs/superpowers/specs/2026-12-22-faultline-design.md`, this plan, the app path, the three screenshots, and the detector output. Ask it to compare the rendered result and source against every spec section, especially visual-world fidelity, simulation causality, phone/keyboard/reduced-motion behavior, bounded rendering, score transparency, and share privacy. Require findings ranked by severity with exact file references. Fix any blocking/high findings and rerun the affected Nx and browser checks; do not broaden scope or reopen approved decisions.

- [ ] **Step 7: Write the final design record and commit the verified app**

Only after the detector and fresh review are complete, write `apps/web/faultline/DESIGN.md` containing:

- The final concept name, direction key `171a2270`, thesis, palette roles, bundled fonts, and pictogram language.
- The final responsive layout and actual free-play, failure, recovery, challenge, and sharing behavior.
- Accessibility, reduced-motion/no-canvas, rendering-budget, and hidden-tab behavior.
- The actual Nx verification results, browser viewport checks, detector verdict, fresh-review outcome, and relative links to the three screenshots.
- A final verdict that states any remaining verified limitation explicitly; no placeholder or aspirational items.

Write `.impeccable/design.json` using the schema required by the loaded `impeccable` skill, with the same direction key, actual artifact references, review verdict, and verification results. Write `.impeccable/pr-body.md` from those same verified Nx and browser results with a link to the design record. Keep the HTML direction comment in production. Commit the completed implementation and records:

```bash
git add apps/web/faultline tsconfig.json bun.lock
git commit -m "feat(faultline): deliver breakable distributed-system exhibit"
git status --short
```

Expected: the final commit contains only intended app/root registration files and design artifacts, and the worktree is clean.

- [ ] **Step 8: Deliver through the approved pull-request path**

Confirm the current branch is `feat/faultline`, push the final commit, and create the pull request into `dev`, assigned to `@nauijohn`, using the verified body written in Step 7:

```bash
git push -u origin feat/faultline
gh pr create --base dev --head feat/faultline --assignee nauijohn --title "feat(faultline): add breakable distributed-system exhibit" --body-file apps/web/faultline/.impeccable/pr-body.md
```

Do not invent verification results in the PR body. Return the PR URL and the exact final verification summary.
