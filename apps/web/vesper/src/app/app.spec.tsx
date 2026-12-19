import { render, screen, fireEvent } from '@testing-library/react';
import App from './app';

describe('Vesper Atelier', () => {
  it('renders the hero and chapter headings', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Vesper No. I' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Amber folds, bronze joins' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Request a private viewing' }),
    ).toBeTruthy();
  });

  it('toggles between Daylight and Illuminated', () => {
    render(<App />);
    const daylight = screen.getByRole('button', { name: 'Daylight' });
    const illuminated = screen.getByRole('button', { name: 'Illuminated' });
    expect(daylight.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(illuminated);
    expect(illuminated.getAttribute('aria-pressed')).toBe('true');
    expect(daylight.getAttribute('aria-pressed')).toBe('false');
  });

  it('rejects an invalid viewing request and accepts a valid one', () => {
    render(<App />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Request a private viewing' }),
    );
    expect(screen.getByRole('alert')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Request a private viewing' }),
    );
    expect(screen.getByText('Your request is noted')).toBeTruthy();
    expect(screen.getByText(/never transmitted/)).toBeTruthy();
  });
});
