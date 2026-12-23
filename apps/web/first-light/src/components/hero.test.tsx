import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Hero } from './hero';
import { createPour } from '#lib/pour';

vi.mock('#lib/webgl', () => ({ supportsWebGL: () => false }));

function renderHero() {
  const pour = createPour();
  render(<Hero pour={pour} />);
  return pour;
}

function finish(pour: ReturnType<typeof createPour>, target = 60) {
  act(() => {
    while (
      pour.getState().phase === 'pouring' &&
      pour.getState().grams < target
    )
      pour.tick(100);
    pour.take();
  });
}

describe('hero without WebGL', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn<() => void>(),
        removeEventListener: vi.fn<() => void>(),
      }),
    );
  });
  it('pulls, pours, takes the glass and shows a result', () => {
    const pour = renderHero();
    const action = screen.getByRole('button', { name: 'Pull the lever' });
    action.focus();
    fireEvent.click(action);
    expect(screen.getByRole('button', { name: 'Take the glass' })).toBe(
      document.activeElement,
    );
    fireEvent.click(action);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(
      /sour|even|bitter|at once/i,
    );
    expect(screen.getByText(/extraction/i)).toBeTruthy();
    expect(
      screen.getByRole('img', {
        name: /extraction scale.*sour below 17.*balanced from 17 to 23.*bitter above 23/i,
      }),
    ).toBeTruthy();
    expect(screen.queryByText(/your morning, in a glass/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Pull another' })).toBe(
      document.activeElement,
    );
    expect(pour.getState().phase).toBe('done');
  });
  it('gives sour-shot advice at about 30 g', () => {
    const pour = renderHero();
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    finish(pour, 30);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Sharp and sour.',
    );
    expect(screen.getByText('Try a finer grind.')).toBeTruthy();
  });
  it('locks grind while pouring', () => {
    renderHero();
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    expect(document.querySelector('input[aria-label="Grind"]')).toHaveProperty(
      'disabled',
      true,
    );
  });
  it('resets focus and keeps grind for another shot', () => {
    const pour = renderHero();
    fireEvent.change(document.querySelector('input[aria-label="Grind"]')!, {
      target: { value: '4' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    act(() => pour.take());
    fireEvent.click(screen.getByRole('button', { name: 'Pull another' }));
    expect(screen.getByRole('button', { name: 'Pull the lever' })).toBe(
      document.activeElement,
    );
    expect(pour.getState().grind).toBe(4);
  });
  it('compares the second result with the first', () => {
    const pour = renderHero();
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    finish(pour, 20);
    fireEvent.click(screen.getByRole('button', { name: 'Pull another' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    finish(pour, 30);
    expect(screen.getByText(/Last time:/)).toBeTruthy();
  });
  it('announces phases without announcing running grams', () => {
    const pour = renderHero();
    const status = screen.getByRole('status');
    fireEvent.click(screen.getByRole('button', { name: 'Pull the lever' }));
    expect(status.textContent).toBe('Pouring');
    act(() => pour.tick(100));
    expect(status.textContent).not.toMatch(/\d+(\.\d+)? g/);
    act(() => pour.take());
    expect(status.textContent).toMatch(
      /Sharp and sour|Sweet and even|Dark and bitter|Sour and bitter/,
    );
  });
});
