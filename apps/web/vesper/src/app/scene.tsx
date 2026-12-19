import type { ReactNode } from 'react';

export type SceneView = 'room' | 'reveal' | 'folds' | 'scale';

export interface SceneProps {
  view: SceneView;
  lit: boolean;
  className?: string;
  labelledBy: string;
}

/**
 * One original rendering of "Vesper No. I" — a sculptural chandelier of folded
 * amber glass panels and sculpted bronze. Every view reuses the same geometry
 * (same panel path, same tiers, same bronze work), so the object and its light
 * stay consistent as the camera moves.
 */

// A single folded amber glass panel: a tall pleated blade with a centre fold.
const PANEL_PATH = 'M0 0 L26 8 L30 96 L14 118 L-2 96 Z';

function AmberPanel({
  x,
  y,
  scale = 1,
  flip = false,
}: {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
    >
      <path d={PANEL_PATH} className="amber-panel" />
      <path d="M14 4 L14 110" className="amber-fold" />
      <path d="M14 4 L26 8 M14 4 L-2 96" className="amber-facet" />
    </g>
  );
}

// One radial tier of folded panels around the bronze core.
function Tier({
  y,
  radius,
  count,
  scale = 1,
}: {
  y: number;
  radius: number;
  count: number;
  scale?: number;
}) {
  const panels: ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = -radius + t * radius * 2;
    // Foreshortened arc: outer panels sit slightly higher and narrower.
    const depth = Math.abs(t - 0.5) * 2;
    const py = y - (1 - depth) * radius * 0.12;
    const s = scale * (1 - depth * 0.28);
    panels.push(<AmberPanel key={i} x={x} y={py} scale={s} flip={t < 0.5} />);
  }
  return <g>{panels}</g>;
}

// The complete chandelier, drawn around a vertical axis at x=0, canopy at y=0.
function Chandelier({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      {/* suspension */}
      <line x1="0" y1="0" x2="0" y2="34" className="bronze-stroke" />
      {/* canopy */}
      <path d="M-26 0 L26 0 L16 12 L-16 12 Z" className="bronze-fill" />
      {/* stem */}
      <rect x="-5" y="34" width="10" height="186" className="bronze-fill" />
      {/* tier rings (sculpted bronze joins) */}
      <ellipse cx="0" cy="72" rx="118" ry="13" className="bronze-ring" />
      <ellipse cx="0" cy="132" rx="88" ry="10" className="bronze-ring" />
      <ellipse cx="0" cy="182" rx="56" ry="7" className="bronze-ring" />
      {/* arms */}
      <path d="M0 60 C-60 58 -100 62 -118 70" className="bronze-stroke" />
      <path d="M0 60 C60 58 100 62 118 70" className="bronze-stroke" />
      <path d="M0 122 C-45 120 -72 124 -88 130" className="bronze-stroke" />
      <path d="M0 122 C45 120 72 124 88 130" className="bronze-stroke" />
      {/* folded amber glass tiers */}
      <Tier y={76} radius={112} count={9} />
      <Tier y={136} radius={82} count={7} scale={0.86} />
      <Tier y={186} radius={50} count={5} scale={0.7} />
      {/* finial drop */}
      <line x1="0" y1="220" x2="0" y2="246" className="bronze-stroke" />
      <path d="M0 246 L9 262 L0 282 L-9 262 Z" className="amber-panel" />
      <path d="M0 246 L0 282" className="amber-fold" />
    </g>
  );
}

// Warm light cast across the ceiling when the piece is illuminated.
function CeilingGlow({ width = 560 }: { width?: number }) {
  return (
    <g className="glow-layer" aria-hidden="true">
      <ellipse
        cx="0"
        cy="-8"
        rx={width * 0.52}
        ry="60"
        className="glow glow-wide"
      />
      <ellipse
        cx="0"
        cy="-4"
        rx={width * 0.34}
        ry="36"
        className="glow glow-mid"
      />
      <ellipse
        cx="0"
        cy="0"
        rx={width * 0.18}
        ry="18"
        className="glow glow-core"
      />
      {/* soft radial reflection streaks */}
      {[-0.8, -0.4, 0.4, 0.8].map((k) => (
        <path
          key={k}
          d={`M0 10 L${k * width * 0.46} -64`}
          className="glow-ray"
        />
      ))}
    </g>
  );
}

function RoomScene() {
  return (
    <g>
      <rect x="-400" y="-320" width="800" height="640" className="room-wall" />
      {/* wall panelling, floor-to-ceiling oxblood */}
      {[-320, -160, 0, 160, 320].map((x) => (
        <rect
          key={x}
          x={x - 64}
          y="-280"
          width="128"
          height="520"
          className="room-panel"
        />
      ))}
      <rect x="-400" y="240" width="800" height="80" className="room-floor" />
      <line x1="-400" y1="240" x2="400" y2="240" className="room-floorline" />
      <g transform="translate(0 -270)">
        <CeilingGlow />
      </g>
      <g transform="translate(0 -252)">
        <Chandelier />
      </g>
      {/* floor reflection */}
      <ellipse cx="0" cy="262" rx="150" ry="14" className="floor-sheen" />
    </g>
  );
}

function RevealScene() {
  return (
    <g>
      <rect x="-400" y="-320" width="800" height="640" className="room-wall" />
      {[-300, -100, 100, 300].map((x) => (
        <rect
          key={x}
          x={x - 84}
          y="-300"
          width="168"
          height="640"
          className="room-panel"
        />
      ))}
      <g transform="translate(0 -150)">
        <CeilingGlow width={720} />
      </g>
      <g transform="translate(0 -120) scale(1.55)">
        <Chandelier />
      </g>
    </g>
  );
}

function FoldsScene() {
  return (
    <g>
      <rect x="-400" y="-320" width="800" height="640" className="detail-bg" />
      {/* macro: the same folded panels and bronze ring join, up close */}
      <g transform="translate(-30 -70) scale(2.3)">
        <ellipse cx="0" cy="0" rx="150" ry="16" className="bronze-ring" />
        <path d="M-60 -4 C-30 -10 30 -10 60 -4" className="bronze-stroke" />
        <AmberPanel x={-96} y={8} scale={1.15} />
        <AmberPanel x={-8} y={10} scale={1.15} flip />
        <AmberPanel x={70} y={8} scale={1.15} />
      </g>
      {/* a single blade catching the light in the corner */}
      <g transform="translate(240 130) scale(1.7)">
        <AmberPanel x={0} y={0} scale={1} flip />
      </g>
    </g>
  );
}

function ScaleScene() {
  return (
    <g>
      <rect x="-400" y="-320" width="800" height="640" className="room-wall" />
      <rect x="-400" y="200" width="800" height="120" className="room-floor" />
      <g transform="translate(0 -300)">
        <CeilingGlow width={640} />
      </g>
      <g transform="translate(0 -282)">
        <Chandelier />
      </g>
      {/* dining table, drawn to the same scale as the chandelier */}
      <g className="table">
        <rect x="-220" y="188" width="440" height="10" className="table-top" />
        <rect x="-206" y="198" width="14" height="70" className="table-leg" />
        <rect x="192" y="198" width="14" height="70" className="table-leg" />
        {/* chairs */}
        {[-260, -150, -60, 60, 150, 260].map((x) => (
          <path
            key={x}
            d={`M${x - 22} 268 L${x - 22} 216 L${x - 26} 216 L${x - 26} 176 L${x - 18} 176 L${x - 18} 214 L${x + 22} 214 L${x + 22} 268`}
            className="table-leg"
          />
        ))}
        {/* table settings */}
        {[-150, -60, 60, 150].map((x) => (
          <ellipse
            key={x}
            cx={x}
            cy="186"
            rx="26"
            ry="4"
            className="table-setting"
          />
        ))}
      </g>
      <ellipse cx="0" cy="276" rx="240" ry="12" className="floor-sheen" />
    </g>
  );
}

export function VesperScene({ view, lit, className, labelledBy }: SceneProps) {
  const content =
    view === 'room' ? (
      <RoomScene />
    ) : view === 'reveal' ? (
      <RevealScene />
    ) : view === 'folds' ? (
      <FoldsScene />
    ) : (
      <ScaleScene />
    );

  return (
    <svg
      viewBox="-400 -320 800 640"
      role="img"
      aria-labelledby={labelledBy}
      className={`scene ${lit ? 'is-lit' : 'is-day'} ${className ?? ''}`}
      preserveAspectRatio="xMidYMid slice"
    >
      {content}
    </svg>
  );
}
