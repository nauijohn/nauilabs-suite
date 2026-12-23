import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './app';

vi.mock('#lib/webgl', () => ({ supportsWebGL: () => false }));

describe('First Light page', () => {
  it('renders the complete page with one shared stage', () => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn<() => void>(),
      removeEventListener: vi.fn<() => void>(),
    }));
    const { container } = render(<App />);
    expect(screen.getByRole('heading', { name: 'Built to be pulled.' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Same beans. Four mornings.' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reserve a demo machine' })).toBeTruthy();
    expect(container.querySelectorAll('canvas')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(1);
  });
});
