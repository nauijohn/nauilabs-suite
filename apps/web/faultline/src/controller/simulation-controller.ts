import { BASE_CONFIG, BLACK_FRIDAY_CONFIG } from '../simulation/config';
import { createSimulation } from '../simulation/engine';
import type {
  ScenarioConfig,
  Simulation,
  SimulationAction,
  SimulationSnapshot,
} from '../simulation/types';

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

export const browserDriver: ControllerDriver = {
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
  subscribeVisibility(listener) {
    const onVisibility = () => listener(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();
    return () => document.removeEventListener('visibilitychange', onVisibility);
  },
};

export class SimulationController {
  private readonly listeners = new Set<() => void>();
  private engine: Simulation;
  private snapshot: ControllerSnapshot;
  private frameHandle: number | null = null;
  private wallStartMs: number | null = null;
  private simulationStartMs = 0;
  private hidden = false;
  private unsubscribeVisibility: (() => void) | null = null;

  constructor(
    private readonly driver = browserDriver,
    private readonly factory: SimulationFactory = (config) =>
      createSimulation(config, { retainRequestHistory: false }),
    autoConnect = true,
  ) {
    this.engine = factory(BASE_CONFIG);
    this.snapshot = {
      simulation: this.engine.getSnapshot(),
      mode: 'free-play',
      paused: false,
      error: null,
    };
    if (autoConnect) this.connect();
  }

  readonly connect = () => {
    if (this.unsubscribeVisibility) return;
    this.unsubscribeVisibility = this.driver.subscribeVisibility((hidden) => {
      this.hidden = hidden;
      this.stopFrame();
      this.updatePlayback(this.snapshot.paused);
    });
    this.scheduleFrame();
  };

  readonly getSnapshot = () => this.snapshot;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly dispatch = (action: SimulationAction) => {
    if (!this.snapshot.simulation.running) return;
    try {
      this.publish({
        ...this.snapshot,
        simulation: this.engine.dispatch(action),
      });
    } catch (error) {
      this.stopWithError(error);
    }
  };

  readonly pause = () => {
    if (!this.snapshot.simulation.running) return;
    this.stopFrame();
    this.updatePlayback(true);
  };

  readonly resume = () => {
    if (!this.snapshot.paused || this.snapshot.error) return;
    this.updatePlayback(false);
  };

  readonly reset = () => this.restart(this.snapshot.mode);
  readonly startChallenge = () => this.restart('challenge');
  readonly startFreePlay = () => this.restart('free-play');

  readonly destroy = () => {
    this.stopFrame();
    this.unsubscribeVisibility?.();
    this.unsubscribeVisibility = null;
    this.listeners.clear();
  };

  private restart(mode: ControllerSnapshot['mode']): void {
    this.stopFrame();
    try {
      const engine = this.factory(
        mode === 'challenge' ? BLACK_FRIDAY_CONFIG : BASE_CONFIG,
      );
      const simulation = engine.getSnapshot();
      this.engine = engine;
      this.publish({
        mode,
        simulation: { ...simulation, running: !this.hidden },
        paused: false,
        error: null,
      });
      this.scheduleFrame();
    } catch (error) {
      this.stopWithError(error);
    }
  }

  private updatePlayback(paused: boolean): void {
    const { simulation, error } = this.snapshot;
    const running = !paused && !this.hidden && !simulation.ended && !error;
    if (paused !== this.snapshot.paused || running !== simulation.running) {
      this.publish({
        ...this.snapshot,
        paused,
        simulation: { ...simulation, running },
      });
    }
    this.scheduleFrame();
  }

  private readonly onFrame = (wallTimeMs: number) => {
    this.frameHandle = null;
    if (!this.snapshot.simulation.running) return;

    if (this.wallStartMs === null) {
      this.wallStartMs = wallTimeMs;
      this.simulationStartMs = this.snapshot.simulation.timeMs;
    }

    const elapsedMs = Math.floor(wallTimeMs - this.wallStartMs);
    const target = Math.max(
      this.snapshot.simulation.timeMs,
      this.simulationStartMs + elapsedMs,
    );
    try {
      if (target > this.snapshot.simulation.timeMs) {
        this.publish({
          ...this.snapshot,
          simulation: this.engine.advanceTo(target),
        });
      }
    } catch (error) {
      this.stopWithError(error);
      return;
    }
    this.scheduleFrame();
  };

  private stopWithError(error: unknown): void {
    this.stopFrame();
    this.publish({
      ...this.snapshot,
      paused: true,
      error: error instanceof Error ? error.message : String(error),
      simulation: { ...this.snapshot.simulation, running: false },
    });
  }

  private scheduleFrame(): void {
    if (
      this.unsubscribeVisibility &&
      this.frameHandle === null &&
      this.snapshot.simulation.running
    ) {
      this.frameHandle = this.driver.requestFrame(this.onFrame);
    }
  }

  private stopFrame(): void {
    if (this.frameHandle !== null) this.driver.cancelFrame(this.frameHandle);
    this.frameHandle = null;
    this.wallStartMs = null;
  }

  private publish(snapshot: ControllerSnapshot): void {
    this.snapshot = snapshot;
    for (const listener of this.listeners) listener();
  }
}
