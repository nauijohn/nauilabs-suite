import type { ControllerDriver } from '../simulation-controller';

export class ManualDriver implements ControllerDriver {
  private callback: ((timeMs: number) => void) | null = null;
  private visibilityListener: ((hidden: boolean) => void) | null = null;

  requestFrame(callback: (timeMs: number) => void): number {
    this.callback = callback;
    return 1;
  }
  cancelFrame(): void {
    this.callback = null;
  }
  subscribeVisibility(listener: (hidden: boolean) => void): () => void {
    this.visibilityListener = listener;
    return () => {
      this.visibilityListener = null;
    };
  }
  frame(timeMs: number): void {
    const callback = this.callback;
    this.callback = null;
    callback?.(timeMs);
  }
  setHidden(hidden: boolean): void {
    this.visibilityListener?.(hidden);
  }
}
