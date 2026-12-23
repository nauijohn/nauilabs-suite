import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Tour } from './tour';

describe('machine tour', () => {
  it('shows the four working parts and selects a hood', () => {
    const onHood = vi.fn<(hood: 'amber' | 'smoke' | 'sea') => void>();
    render(<Tour hood="amber" onHood={onHood} onView={() => undefined} />);
    for (const name of ['The lever.', 'The spring.', 'The glass.', 'The hood.'])
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: 'Hood glass' })).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Sea' }));
    expect(onHood).toHaveBeenCalledWith('sea');
  });

  it('selects the closest tour stop when it enters view', () => {
    const onView =
      vi.fn<(view: 'hero' | 'lever' | 'spring' | 'glass' | 'hood') => void>();
    let observe: IntersectionObserverCallback = () => undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: IntersectionObserverCallback) {
          observe = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    render(<Tour hood="amber" onHood={() => undefined} onView={onView} />);
    const target = screen
      .getByRole('heading', { name: 'The glass.' })
      .closest('article')!;
    observe(
      [
        {
          target,
          isIntersecting: true,
          intersectionRatio: 0.8,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
    expect(onView).toHaveBeenCalledWith('glass');
  });
});
