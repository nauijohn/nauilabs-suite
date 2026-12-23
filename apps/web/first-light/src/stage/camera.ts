export type ViewName = 'hero' | 'lever' | 'spring' | 'glass' | 'hood';
export interface CameraView {
  a: number;
  e: number;
  distance: number;
  target: [number, number, number];
}
const views: Record<ViewName, CameraView> = {
  hero: { a: -1, e: 0.13, distance: 178, target: [0, 33.5, 0] },
  lever: { a: -0.9, e: 0.15, distance: 90, target: [-7, 52, 0] },
  spring: { a: -0.8, e: 0.08, distance: 75, target: [-7, 36, 0] },
  glass: { a: -0.8, e: 0.08, distance: 60, target: [-6, 22, 1] },
  hood: { a: -1.2, e: 0.2, distance: 125, target: [4, 50, 0] },
};
export function cameraBlend(elapsed: number, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  const progress = Math.min(1, Math.max(0, elapsed / 900));
  return 1 - (1 - progress) ** 3;
}

export function viewFor(name: ViewName): CameraView {
  return views[name];
}

export function horizontalOffset(view: ViewName, width: number): number {
  if (width < 1024) return 0;
  return width * (view === 'hero' ? -0.2 : 0.18);
}
