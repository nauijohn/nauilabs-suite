export function pullFromDrag(
  startY: number,
  y: number,
  travel: number,
): number {
  if (travel <= 0) return 0;
  return Math.min(1, Math.max(0, (y - startY) / travel));
}
