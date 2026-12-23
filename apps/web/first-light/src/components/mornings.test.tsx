import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Hero } from './hero';
import { Mornings, PuckDiagram } from './mornings';
import { createPour } from '#lib/pour';

describe('four mornings', () => {
  it('distinguishes fast, even, lingering and channelled flow', () => {
    render(<Mornings pour={createPour()} />);
    const arrows = (taste: string) =>
      screen
        .getByRole('img', { name: new RegExp(taste) })
        .querySelectorAll('[marker-end]');
    expect(arrows('sour')).toHaveLength(2);
    expect(arrows('balanced')).toHaveLength(3);
    expect(arrows('bitter')).toHaveLength(3);
    expect(arrows('bitter')[0].hasAttribute('stroke-dasharray')).toBe(true);
    expect(arrows('uneven')).toHaveLength(1);
  });

  it('draws the same grounds each time', () => {
    const grounds = () =>
      render(<PuckDiagram taste="balanced" />).container.querySelector('g')
        ?.innerHTML;
    expect(grounds()).toBe(grounds());
  });

  it('configures the Balanced recipe and pours a sweet, even shot', async () => {
    const pour = createPour();
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }));
    Element.prototype.scrollIntoView = vi.fn<() => void>();
    render(
      <>
        <Hero pour={pour} />
        <Mornings pour={pour} />
      </>,
    );
    const card = screen
      .getByRole('heading', { name: 'balanced' })
      .closest('article')!;
    fireEvent.click(screen.getByRole('button', { name: 'Try Balanced' }));
    expect(pour.getState().grind).toBe(4);
    expect(pour.getState().pull).toBe(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Pull the lever' })).toBe(
        document.activeElement,
      ),
    );
    expect(card.textContent).toContain('Take the glass at 36 g');
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    act(() => {
      while (pour.getState().grams < 36) pour.tick(100);
      pour.take();
    });
    expect(
      screen.getByRole('heading', { name: 'Sweet and even.' }),
    ).toBeTruthy();
  });

  it('ignores recipe actions while pouring', () => {
    const pour = createPour();
    pour.drag(1);
    pour.release();
    render(<Mornings pour={pour} />);
    fireEvent.click(screen.getAllByRole('button', { name: /^Try / })[0]);
    expect(pour.getState().grind).toBe(9);
    expect(pour.getState().phase).toBe('pouring');
  });
});
