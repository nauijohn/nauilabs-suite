import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Reserve } from './reserve';

describe('reserve', () => {
  it('validates fields locally and focuses the first invalid field', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    const storage = vi.spyOn(Storage.prototype, 'setItem');
    render(<Reserve hood="sea" />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Reserve a demo machine' }),
    );
    expect(screen.getByLabelText('Name')).toBe(document.activeElement);
    expect(screen.getByText('Enter your name.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'wrong' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Reserve a demo machine' }),
    );
    expect(screen.getByLabelText('Email')).toBe(document.activeElement);
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
    expect(storage).not.toHaveBeenCalled();
  });

  it('shows a pretend reservation and the chosen hood', () => {
    render(<Reserve hood="sea" />);
    expect(screen.getByText('Sea glass hood')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Ada' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Reserve a demo machine' }),
    );
    expect(
      screen.getByText('Reserved, in a pretend sort of way. Nothing was sent.'),
    ).toBeTruthy();
  });
});
