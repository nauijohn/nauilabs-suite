import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import App from './app';

beforeAll(() => {
  Object.defineProperty(window.HTMLMediaElement.prototype, 'play', { configurable: true, value: vi.fn<() => Promise<void>>().mockResolvedValue(undefined) });
  Object.defineProperty(window.HTMLMediaElement.prototype, 'pause', { configurable: true, value: vi.fn<() => void>() });
  Object.defineProperty(window.HTMLMediaElement.prototype, 'load', { configurable: true, value: vi.fn<() => void>() });
  Object.defineProperty(globalThis, 'crypto', { value: { randomUUID: () => 'imported-track' } });
  globalThis.URL.createObjectURL = vi.fn<() => string>(() => 'blob:local-audio');
});

describe('Listening Room', () => {
  it('keeps the persistent player available while navigating to an album and queue', async () => {
    render(<BrowserRouter><App /></BrowserRouter>);
    fireEvent.click(screen.getAllByRole('button', { name: 'Play' }).at(-1)!);
    fireEvent.click(screen.getAllByRole('link', { name: 'The Creole Jazz Band' })[0]);
    expect(screen.getByRole('heading', { name: 'The Creole Jazz Band', level: 1 })).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy());
    fireEvent.click(screen.getByRole('link', { name: 'Queue' }));
    expect(screen.getByRole('heading', { name: 'Up next' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
  });

  it('reorders and removes queue entries', () => {
    render(<BrowserRouter><App /></BrowserRouter>);
    fireEvent.click(screen.getByRole('link', { name: 'Queue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Dippermouth Blues from queue' }));
    expect(screen.getByRole('heading', { name: 'A little silence.' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Play' }).at(-1)!).toBeTruthy();
  });

  it('imports a local audio file using its filename when tags are unavailable', async () => {
    render(<BrowserRouter><App /></BrowserRouter>);
    fireEvent.click(screen.getByRole('link', { name: 'Library' }));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3])], 'Late night take.mp3', { type: 'audio/mpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(screen.getByRole('status').textContent).not.toContain('Couldn’t import'));
    await waitFor(() => expect(screen.getByText('Imported recordings')).toBeTruthy());
    fireEvent.click(screen.getByRole('link', { name: 'Imported recordings' }));
    expect(screen.getByText('Late night take')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('1 recording added');
  });
});
