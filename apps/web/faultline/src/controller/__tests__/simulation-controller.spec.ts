import type { ScenarioConfig, Simulation } from '../../simulation/types';
import { createSimulation } from '../../simulation/engine';
import { SimulationController } from '../simulation-controller';

import { ManualDriver } from './manual-driver';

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
    expect(first.getSnapshot().simulation).toEqual(
      second.getSnapshot().simulation,
    );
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

    expect(controller.getSnapshot().error).toBe(
      'Invariant: negative capacity.',
    );
    expect(controller.getSnapshot().simulation).toEqual({
      ...valid,
      running: false,
    });
    expect(controller.getSnapshot().paused).toBe(true);
    controller.reset();
    expect(controller.getSnapshot().error).toBeNull();
  });
});
