import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPour } from '#lib/pour';
import { Hero } from './hero';

const stageCallbacks: { onError?: () => void } = {};
vi.mock('#lib/webgl', () => ({ supportsWebGL: () => true }));
vi.mock('../stage/stage', () => ({
  default: ({ onError }: { onError(): void }) => {
    stageCallbacks.onError = onError;
    return <div data-testid="live-stage" />;
  },
}));
vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
  setTimeout(() => callback(0), 0),
);
vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) =>
  clearTimeout(id),
);

describe('stage failure', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi
        .fn()
        .mockReturnValue({
          matches: true,
          addEventListener: vi.fn<() => void>(),
          removeEventListener: vi.fn<() => void>(),
        }),
    );
  });
  it('returns to the still and keeps the shot usable', async () => {
    const pour = createPour();
    render(<Hero pour={pour} />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Pull the lever' }),
    );
    act(() => stageCallbacks.onError?.());
    expect(screen.queryByTestId('live-stage')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Take the glass' }));
    expect(pour.getState().phase).toBe('done');
  });
});
