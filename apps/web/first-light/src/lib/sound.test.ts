import { beforeEach, describe, expect, it, vi } from 'vitest';
import { play, setEnabled, startPour, stopPour } from './sound';

const playMock = vi.fn<() => Promise<void>>().mockResolvedValue();
const pauseMock = vi.fn<() => void>();
class AudioMock {
  loop = false;
  volume = 1;
  currentTime = 0;
  constructor(public src: string) {}
  play = playMock;
  pause = pauseMock;
}
vi.stubGlobal('Audio', AudioMock);

describe('sound', () => {
  beforeEach(() => {
    setEnabled(false);
    playMock.mockClear();
    pauseMock.mockClear();
  });
  it('does not create or play audio while disabled', () => {
    play('clank');
    startPour();
    expect(playMock).not.toHaveBeenCalled();
  });
  it('plays only after opting in and stops the pour', () => {
    setEnabled(true);
    play('clank');
    startPour();
    expect(playMock).toHaveBeenCalledTimes(2);
    stopPour();
    expect(pauseMock).toHaveBeenCalled();
  });
  it('silences audio when disabled', () => {
    setEnabled(true);
    startPour();
    setEnabled(false);
    expect(pauseMock).toHaveBeenCalled();
  });
});
