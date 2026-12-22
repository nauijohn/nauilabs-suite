import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ITEMS, type ItemId } from '#lib/items';
import { CARGO_HEIGHT, move, type Load } from '#lib/packing';
import { trayLanding } from './use-load';

type Source = { item: ItemId; key?: string };
interface Gesture extends Source {
  pointer: number;
  target: Element;
  startX: number;
  startY: number;
  touchTray: boolean;
  grab: number;
  active: boolean;
}

export interface Preview extends Source {
  x: number;
  y: number;
  width: number;
  column: number | null;
  landing: number | null;
}

function localPoint(space: SVGGElement | null, x: number, y: number) {
  const matrix = space?.getScreenCTM?.();
  return matrix ? new DOMPoint(x, y).matrixTransform(matrix.inverse()) : null;
}

export function useDrag({
  load,
  length,
  onDrop,
}: {
  load: Load;
  length: number;
  onDrop: (source: Source, x: number) => void;
}) {
  const space = useRef<SVGGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  function position(event: ReactPointerEvent, drag: Gesture): Preview {
    const { clientX, clientY } = event;
    const point = localPoint(space.current, clientX, clientY);
    const width =
      ITEMS[drag.item].w * (space.current?.getScreenCTM?.()?.a ?? 8);
    const inside =
      point &&
      point.x >= 0 &&
      point.x < length &&
      point.y >= -CARGO_HEIGHT &&
      point.y <= 0;
    const column = inside ? Math.max(0, Math.round(point.x - drag.grab)) : null;
    let y: number | null = null;
    if (column !== null) {
      y = drag.key
        ? (move(load, drag.key, column)?.find((p) => p.key === drag.key)?.y ??
          null)
        : trayLanding(load, drag.item, column);
    }
    return {
      item: drag.item,
      key: drag.key,
      x: clientX - (drag.grab / ITEMS[drag.item].w) * width,
      y: clientY - (width * ITEMS[drag.item].h) / ITEMS[drag.item].w / 2,
      width,
      column,
      landing: y,
    };
  }

  function start(event: ReactPointerEvent, source: Source) {
    if (!event.isPrimary || event.button !== 0 || gesture.current) return;
    suppressClick.current = false;
    const placed = load.find((p) => p.key === source.key);
    const point = localPoint(space.current, event.clientX, event.clientY);
    gesture.current = {
      ...source,
      pointer: event.pointerId,
      target: event.currentTarget,
      startX: event.clientX,
      startY: event.clientY,
      touchTray: event.pointerType === 'touch' && !placed,
      grab: placed && point ? point.x - placed.x : ITEMS[source.item].w / 2,
      active: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function cancel() {
    const drag = gesture.current;
    if (!drag) return;
    gesture.current = null;
    if (drag.target.hasPointerCapture?.(drag.pointer))
      drag.target.releasePointerCapture(drag.pointer);
    setPreview(null);
  }

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape' && gesture.current) {
        if (gesture.current.active) event.preventDefault();
        cancel();
      }
    }
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
    };
  }, []);

  return {
    space,
    start,
    preview,
    handlers: {
      onPointerMove(event: ReactPointerEvent) {
        const drag = gesture.current;
        if (!drag || event.pointerId !== drag.pointer) return;
        if (!drag.active) {
          const dx = event.clientX - drag.startX;
          const dy = event.clientY - drag.startY;
          const starts = drag.touchTray
            ? dy < -8 && -dy > Math.abs(dx)
            : Math.hypot(dx, dy) > 5;
          if (!starts) return;
          drag.active = true;
          suppressClick.current = true;
        }
        setPreview(position(event, drag));
      },
      onPointerUp(event: ReactPointerEvent) {
        const drag = gesture.current;
        if (!drag || event.pointerId !== drag.pointer) return;
        const point = drag.active ? position(event, drag) : null;
        cancel();
        if (point?.column != null) onDrop(drag, point.column);
      },
      onPointerCancel(event: ReactPointerEvent) {
        if (gesture.current?.pointer === event.pointerId) cancel();
      },
      onLostPointerCapture(event: ReactPointerEvent) {
        if (gesture.current?.pointer === event.pointerId) cancel();
      },
      onClickCapture(event: React.MouseEvent) {
        if (!suppressClick.current || event.detail === 0) return;
        suppressClick.current = false;
        event.stopPropagation();
        event.preventDefault();
      },
    },
  };
}
