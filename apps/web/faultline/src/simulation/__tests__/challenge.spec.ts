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
