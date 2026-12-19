import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ForgePage } from './forge-page';

describe('ForgePage', () => {
  it('presents the fictional product, synthetic specifications, and both models', () => {
    render(<ForgePage />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'One piece. Every keystroke.',
    );
    expect(
      screen.getByText('Illustrative specifications for a fictional product. Not production data.'),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Forge', level: 3 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Forge S', level: 3 })).toBeTruthy();
    expect(screen.queryByText(/battery/i)).toBeNull();
  });

  it('acknowledges the prototype preorder locally without submitting anything', () => {
    render(<ForgePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Prototype preorder' }));

    expect(screen.getByRole('status').textContent).toBe('Prototype only. Nothing was submitted.');
  });
});
