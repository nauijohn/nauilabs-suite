import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './app';

describe('Pantry workflow', () => {
  beforeEach(() => localStorage.clear());

  it('adds chickpeas through search and makes the bowl ready to cook', () => {
    render(<App />);
    expect(screen.getAllByText(/missing chickpeas/i).length).toBeGreaterThan(0);

    const input = screen.getByLabelText(/add an ingredient/i);
    fireEvent.change(input, { target: { value: 'chick' } });
    fireEvent.click(screen.getByRole('button', { name: /^add chickpeas$/i }));

    expect(screen.queryByText(/missing chickpeas/i)).toBeNull();
    expect(screen.getAllByText(/ready to cook/i).length).toBeGreaterThan(0);
  });

  it('adds only missing ingredients to the shopping list', () => {
    render(<App />);
    fireEvent.click(
      screen.getByRole('button', { name: /add chickpeas to list/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /shopping list/i }));
    expect(screen.getByText('Chickpeas')).toBeTruthy();
    expect(screen.queryByText('Quinoa')).toBeNull();
  });
});
