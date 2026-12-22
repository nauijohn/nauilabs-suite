import { shareChallenge } from '../browser-share';

describe('shareChallenge', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the native share sheet first', async () => {
    const share = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    expect(await shareChallenge('result text')).toBe('shared');
    expect(share).toHaveBeenCalledWith({
      title: 'Faultline — Survive Black Friday',
      text: 'result text',
    });
  });

  it('copies only after native sharing is unavailable', async () => {
    const writeText = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await shareChallenge('result text')).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('result text');
  });

  it('returns selectable when both routes fail and cancelled when the visitor dismisses share', async () => {
    vi.stubGlobal('navigator', {});
    expect(await shareChallenge('result text')).toBe('selectable');

    vi.stubGlobal('navigator', {
      share: vi
        .fn<() => Promise<void>>()
        .mockRejectedValue(new DOMException('Cancelled', 'AbortError')),
    });
    expect(await shareChallenge('result text')).toBe('cancelled');
  });
});
