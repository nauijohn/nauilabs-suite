import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createPour } from '#lib/pour';
import { Hero } from './hero';
import { StageSlot } from './stage-slot';

const stageCallbacks: { onReady?: () => void; onError?: () => void } = {};
vi.mock('#lib/webgl', () => ({ supportsWebGL: () => true }));
vi.mock('../stage/stage', () => ({
  default: ({ onReady, onError }: { onReady(): void; onError(): void }) => {
    Object.assign(stageCallbacks, { onReady, onError });
    return <div data-testid="live-stage" />;
  },
}));
describe('stage failure', () => {
  it('keeps the still until ready and restores it without interrupting a shot', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn<() => void>(),
        removeEventListener: vi.fn<() => void>(),
      }),
    );
    const pour = createPour();
    const { container } = render(
      <>
        <StageSlot pour={pour} reducedMotion />
        <Hero pour={pour} />
      </>,
    );
    const still = () => container.querySelector('img[src="/stills/dawn.jpg"]');
    await screen.findByTestId('live-stage');
    expect(still()).toBeTruthy();
    act(() => stageCallbacks.onReady?.());
    expect(still()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    act(() => stageCallbacks.onError?.());
    expect(screen.queryByTestId('live-stage')).toBeNull();
    expect(still()).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Take the glass' }));
    expect(pour.getState().phase).toBe('done');
    expect(
      container.querySelector('image[href="/stills/day.jpg"]'),
    ).toBeTruthy();
  });
});
