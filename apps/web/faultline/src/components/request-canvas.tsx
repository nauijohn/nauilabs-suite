import { useEffect, useRef, useState } from 'react';
import type { RequestSnapshot } from '../simulation/types';
import { aggregateRequests } from './request-aggregation';
import { edgeLabel, ROUTES, type LaneId, type Point } from './topology';

export const DIAGRAM_SIZE = 'aspect-[5/4] sm:aspect-[2/1] xl:aspect-[12/5]';
const layer = `pointer-events-none absolute inset-x-0 top-0 w-full ${DIAGRAM_SIZE}`;
const cart = 'M-7-5h3l2 7h7l2-6H-3m2 9h1m4 0h1';

function cartPoint(points: Point[], progress: number): Point {
  const lengths = points
    .slice(1)
    .map(([x, y], index) =>
      Math.hypot(x - points[index][0], y - points[index][1]),
    );
  let distance =
    (0.12 + 0.76 * progress) *
    lengths.reduce((total, length) => total + length, 0);
  for (const [index, length] of lengths.entries()) {
    if (distance <= length) {
      const [startX, startY] = points[index];
      const [endX, endY] = points[index + 1];
      return [
        startX + ((endX - startX) * distance) / length,
        startY + ((endY - startY) * distance) / length,
      ];
    }
    distance -= length;
  }
  return points[points.length - 1];
}

interface RequestCanvasProps {
  requests: RequestSnapshot[];
  running: boolean;
}

export function RequestCanvas({ requests, running }: RequestCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const context = useRef<CanvasRenderingContext2D | null>(null);
  const [available, setAvailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [wide, setWide] = useState(false);
  const [visible, setVisible] = useState(true);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const trackSize = () => {
      const { width, height } = element.getBoundingClientRect();
      setSize({ width, height });
    };
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(trackSize);
    const intersection =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) =>
            setVisible(entry.isIntersecting),
          );
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const layout = window.matchMedia?.('(min-width: 40rem)');
    const trackMotion = () => setReducedMotion(Boolean(motion?.matches));
    const trackLayout = () => setWide(Boolean(layout?.matches));
    try {
      context.current = element.getContext('2d');
    } catch {
      context.current = null;
    }
    setAvailable(Boolean(context.current) && typeof Path2D !== 'undefined');
    resize?.observe(element);
    intersection?.observe(element);
    motion?.addEventListener('change', trackMotion);
    layout?.addEventListener('change', trackLayout);
    if (!resize) window.addEventListener('resize', trackSize);
    trackSize();
    trackMotion();
    trackLayout();
    return () => {
      resize?.disconnect();
      intersection?.disconnect();
      motion?.removeEventListener('change', trackMotion);
      layout?.removeEventListener('change', trackLayout);
      window.removeEventListener('resize', trackSize);
    };
  }, []);

  const fallback = reducedMotion || !available;
  useEffect(() => {
    const element = canvas.current;
    const drawing = context.current;
    const { width, height } = size;
    if (
      !element ||
      !drawing ||
      fallback ||
      !visible ||
      !running ||
      !width ||
      !height
    )
      return;
    const ratio = window.devicePixelRatio || 1;
    const backingWidth = Math.round(width * ratio);
    const backingHeight = Math.round(height * ratio);
    if (element.width !== backingWidth) element.width = backingWidth;
    if (element.height !== backingHeight) element.height = backingHeight;
    drawing.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawing.clearRect(0, 0, width, height);
    drawing.font = 'bold 11px "Atkinson Hyperlegible", sans-serif';
    drawing.lineWidth = 1.6;
    drawing.lineJoin = 'round';
    drawing.lineCap = 'round';
    const symbol = new Path2D(cart);

    for (const glyph of aggregateRequests(requests, 96)) {
      const [x, y] = cartPoint(
        ROUTES[glyph.edgeId][wide ? 'wide' : 'phone'],
        glyph.progress,
      );
      drawing.save();
      const offset =
        glyph.status === 'waiting' ? 9 : glyph.status === 'retrying' ? -21 : -9;
      drawing.translate((x * width) / 100, (y * height) / 100 + offset);
      drawing.strokeStyle = glyph.status === 'retrying' ? '#E85D3F' : '#2457D6';
      if (glyph.floodCount > 0) {
        drawing.setLineDash([2, 1]);
        drawing.strokeStyle = '#172127';
      }
      drawing.stroke(symbol);
      if (glyph.count > 1) {
        drawing.fillStyle = '#172127';
        drawing.fillText(String(glyph.count), 9, 3);
      }
      drawing.restore();
    }
  }, [fallback, requests, running, size, visible, wide]);

  // Clear the last moving frame when starting a new run, even if it starts paused.
  useEffect(() => {
    if (requests.length === 0 && canvas.current && context.current) {
      context.current.clearRect(
        0,
        0,
        canvas.current.width,
        canvas.current.height,
      );
    }
  }, [requests]);

  const counts = new Map<LaneId, { count: number; floodCount: number }>();
  if (fallback) {
    for (const glyph of aggregateRequests(requests, 96)) {
      const total = counts.get(glyph.edgeId) ?? { count: 0, floodCount: 0 };
      total.count += glyph.count;
      total.floodCount += glyph.floodCount;
      counts.set(glyph.edgeId, total);
    }
  }

  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`${layer} ${fallback ? 'invisible' : ''}`}
      />
      {fallback && (
        <>
          <svg
            aria-hidden="true"
            className={layer}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {[...counts].map(([edge, { count, floodCount }]) => {
              const [x, y] = cartPoint(
                ROUTES[edge][wide ? 'wide' : 'phone'],
                0.5,
              );
              return (
                <svg
                  key={edge}
                  x={x - 3}
                  y={y - 6}
                  width="7"
                  height="7"
                  viewBox="-8 -8 24 16"
                  className="text-fault-cobalt"
                >
                  <path
                    d={cart}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeDasharray={floodCount ? '2 1' : undefined}
                  />
                  {count > 1 && (
                    <text x="8" y="3" fontSize="8" fill="currentColor">
                      {count}
                    </text>
                  )}
                </svg>
              );
            })}
          </svg>
          <ul
            aria-label="Request flow counts"
            className="flex flex-wrap gap-x-5 gap-y-1 border-t border-fault-ink/20 px-4 py-2 text-sm"
          >
            {counts.size === 0 && <li>No requests in progress</li>}
            {[...counts].map(([edge, { count, floodCount }]) => (
              <li key={edge}>
                {count} {count === 1 ? 'request' : 'requests'}{' '}
                {floodCount ? 'near' : 'on'} {edgeLabel(edge)}
                {floodCount > 0 && ` (including ${floodCount} injected)`}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
