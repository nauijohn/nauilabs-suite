import { fireEvent, render, screen } from '@testing-library/react';

import type { Summary } from '../city/summary';
import { Timeline } from './Timeline';
import { createTimeline } from './timeline-store';

const summary: Summary = {
  fetched: '2026-12-22',
  firstYear: 1719,
  lastYear: 2026,
  total: 45034,
  noYear: 777,
  noHeight: 53,
  perYear: { '1719': 1, '1900': 12000, '1930': 26103, '1931': 1, '2010': 6152 },
  landmarks: {},
};

function setup(start = 1931) {
  const timeline = createTimeline({ firstYear: 1719, lastYear: 2026, start });
  const view = render(<Timeline timeline={timeline} summary={summary} />);
  return { timeline, slider: screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement, ...view };
}

describe('Timeline', () => {
  it('shows the year and how many of today’s buildings had been built by then', () => {
    setup();

    expect(screen.getByText('1931')).toBeTruthy();
    expect(screen.getByText('38,105 of 45,034 buildings')).toBeTruthy();
  });

  it('says the same thing to a screen reader through the slider', () => {
    const { slider } = setup();

    expect(slider.getAttribute('aria-valuetext')).toBe('1931, 38,105 of 45,034 buildings');
    expect(slider.min).toBe('1719');
    expect(slider.max).toBe('2026');
    expect(slider.value).toBe('1931');
  });

  it('counts every building at the present, the ones with no recorded year included', () => {
    setup(2026);

    expect(screen.getByText('45,034 of 45,034 buildings')).toBeTruthy();
  });

  it('follows a drag of the slider', () => {
    const { slider, timeline } = setup();

    fireEvent.change(slider, { target: { value: '1900' } });

    expect(timeline.getState().year).toBe(1900);
    expect(screen.getByText('12,001 of 45,034 buildings')).toBeTruthy();
  });

  it('moves a year with the arrows, a decade with Page Up and Page Down, and to either end with Home and End', () => {
    const { slider, timeline } = setup();
    const press = (key: string) => fireEvent.keyDown(slider, { key });

    press('ArrowRight');
    expect(timeline.getState().year).toBe(1932);
    press('ArrowUp');
    expect(timeline.getState().year).toBe(1933);
    press('ArrowLeft');
    press('ArrowDown');
    expect(timeline.getState().year).toBe(1931);
    press('PageUp');
    expect(timeline.getState().year).toBe(1941);
    press('PageDown');
    press('PageDown');
    expect(timeline.getState().year).toBe(1921);
    press('Home');
    expect(timeline.getState().year).toBe(1719);
    press('End');
    expect(timeline.getState().year).toBe(2026);
  });

  it('plays and pauses from one button that says what it will do', () => {
    const { timeline } = setup();

    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(timeline.getState().mode).toBe('playing');

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(timeline.getState().mode).toBe('idle');
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('draws one bar per decade, filled up to the year on show', () => {
    const { container } = setup();

    const bars = [...container.querySelectorAll('[data-decade]')];
    expect(bars).toHaveLength(32);
    const built = bars.filter((bar) => bar.getAttribute('data-built') === 'true').map((bar) => bar.getAttribute('data-decade'));
    expect(built.at(-1)).toBe('1930');
    expect(built).toHaveLength(23);
  });

  it('names every era beside its colour', () => {
    setup();

    for (const label of ['Before 1850', '1850–1899', '1900–1919', '1920–1945', '1946–1979', '1980–1999', '2000–today']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
  });
});
