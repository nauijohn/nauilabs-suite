import { render, screen } from '@testing-library/react';
import App from './app';

describe('Faultline shell', () => {
  it('opens on a live shop with an immediate action', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Faultline' }),
    ).toBeTruthy();
    expect(screen.getByText('A distributed system you can break.')).toBeTruthy();
    expect(screen.getByText('Select a service. Break something.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Survive Black Friday' })).toBeTruthy();
  });
});
