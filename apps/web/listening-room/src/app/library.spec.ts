import { describe, expect, it } from 'vitest';
import { addToQueue, moveQueueItem, removeQueueItem } from './queue';
import { readAudioFile } from './metadata';

describe('queue', () => {
  it('adds tracks without duplicating a queued track', () => {
    expect(addToQueue(['a'], ['a', 'b'])).toEqual(['a', 'b']);
  });

  it('moves a track to a new queue position', () => {
    expect(moveQueueItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });

  it('removes only the selected queue entry', () => {
    expect(removeQueueItem(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
  });
});

describe('audio metadata', () => {
  it('reads the title, artist, album and embedded artwork', async () => {
    const text = (value: string) => [0, ...new TextEncoder().encode(value), 0];
    const frame = (id: string, body: number[]) => [
      ...new TextEncoder().encode(id),
      0, 0, 0, body.length,
      0, 0,
      ...body,
    ];
    const tag = new Uint8Array([
      73, 68, 51, 3, 0, 0, 0, 0, 0, 91,
      ...frame('TIT2', text('Dippermouth Blues')),
      ...frame('TPE1', text('King Oliver')),
      ...frame('TALB', text('Creole Jazz')),
      ...frame('APIC', [0, 105, 109, 97, 103, 101, 47, 106, 112, 101, 103, 0, 3, 0, 1, 2, 3]),
    ]);
    const file = new File([tag], 'recording.mp3', { type: 'audio/mpeg' });
    const result = await readAudioFile(file);

    expect(result.title).toBe('Dippermouth Blues');
    expect(result.artist).toBe('King Oliver');
    expect(result.album).toBe('Creole Jazz');
    expect(result.artwork?.type).toBe('image/jpeg');
  });
});
