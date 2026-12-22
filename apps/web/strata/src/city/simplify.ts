import type { Ring } from './format';

/**
 * Removes points from a closed outline that sit within `toleranceMetres` of
 * the line between their neighbours (Douglas–Peucker). A ring that would
 * collapse to fewer than three points is returned as it came.
 */
export function simplifyRing(ring: Ring, toleranceMetres: number): Ring {
  const points = ring.length / 2;
  if (points <= 3) return ring;

  // A closed ring has no ends: split it at point 0 and the point furthest from it.
  let far = 0;
  let farthest = -1;
  for (let i = 1; i < points; i++) {
    const distance = (ring[i * 2]! - ring[0]!) ** 2 + (ring[i * 2 + 1]! - ring[1]!) ** 2;
    if (distance > farthest) {
      farthest = distance;
      far = i;
    }
  }

  const keep = new Uint8Array(points);
  keep[0] = 1;
  keep[far] = 1;
  const limit = toleranceMetres * toleranceMetres;
  // Each span is [from, to] in point indices; `to` may be `points`, meaning back at point 0.
  const spans: Array<[number, number]> = [
    [0, far],
    [far, points],
  ];
  while (spans.length > 0) {
    const [from, to] = spans.pop()!;
    const ax = ring[from * 2]!;
    const ay = ring[from * 2 + 1]!;
    const bx = ring[(to % points) * 2]!;
    const by = ring[(to % points) * 2 + 1]!;
    let worst = -1;
    let worstAt = -1;
    for (let i = from + 1; i < to; i++) {
      const distance = squaredDistanceToSegment(ring[i * 2]!, ring[i * 2 + 1]!, ax, ay, bx, by);
      if (distance > worst) {
        worst = distance;
        worstAt = i;
      }
    }
    if (worst > limit) {
      keep[worstAt] = 1;
      spans.push([from, worstAt], [worstAt, to]);
    }
  }

  const out: Ring = [];
  for (let i = 0; i < points; i++) if (keep[i]) out.push(ring[i * 2]!, ring[i * 2 + 1]!);
  return out.length >= 6 ? out : ring;
}

function squaredDistanceToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
}
