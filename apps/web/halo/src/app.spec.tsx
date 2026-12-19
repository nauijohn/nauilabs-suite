import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('Halo', () => {
  it('shows the ring, both models, and a preorder that does not charge', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /one ring\. both ears/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /machined as a single piece/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /the driver, in section/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /outside stays outside/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /48/i })).toBeTruthy();
    expect(screen.getByRole('radio', { name: /halo ii/i })).toBeTruthy();
    expect(screen.getByText(/a fiction\. nothing is charged/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /mark this preorder/i }));

    expect(screen.getByRole('status').textContent).toMatch(/nothing was charged/i);
    expect(screen.getByRole('button', { name: /noted/i }).hasAttribute('disabled')).toBe(true);
  });
});
