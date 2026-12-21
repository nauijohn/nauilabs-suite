import { useEffect, useRef } from 'react';
import { mountSurface, type SurfaceKind } from '#lib/gl';

type SurfaceCanvasProps = {
  kind: SurfaceKind;
  label: string;
  className?: string;
  textureUrl?: string;
  plateIndex?: number;
};

function createTypeAtlas() {
  const atlas = document.createElement('canvas');
  atlas.width = 1536;
  atlas.height = 768;
  const context = atlas.getContext('2d');
  if (!context) return atlas;
  context.fillStyle = '#000000';
  context.fillRect(0, 0, atlas.width, atlas.height);
  context.fillStyle = '#ffffff';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = 'italic 400 470px "Instrument Serif", Georgia, serif';
  context.fillText('Nacre', atlas.width / 2, atlas.height / 2 + 24);
  return atlas;
}

export function SurfaceCanvas({
  kind,
  label,
  className = '',
  textureUrl,
  plateIndex,
}: SurfaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let cleanup: () => void = () => undefined;

    const mount = (texture?: TexImageSource) => {
      if (cancelled) return;
      try {
        cleanup = mountSurface(canvas, { kind, texture, plateIndex });
      } catch (error) {
        console.error('Nacre surface could not start.', error);
      }
    };

    if (kind === 'type') {
      try {
        mount(createTypeAtlas());
      } catch {
        mount();
      }
    } else if (textureUrl) {
      const image = new Image();
      image.onload = () => mount(image);
      image.onerror = () => mount();
      image.src = textureUrl;
    } else {
      mount();
    }

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [kind, plateIndex, textureUrl]);

  return (
    <canvas
      ref={canvasRef}
      width={1280}
      height={800}
      className={`surface-canvas ${className}`}
      data-surface={kind}
      role="img"
      aria-label={label}
    />
  );
}
