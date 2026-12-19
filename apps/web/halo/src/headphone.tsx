import { useId, type ReactNode } from 'react';

type View = 'front' | 'side' | 'section' | 'rim';

type HeadphoneProps = {
  view: View;
  title?: string;
  decorative?: boolean;
};

function along(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  from: number,
  to: number,
  count: number,
) {
  return Array.from({ length: count }, (_, index) => {
    const t = from + ((to - from) * index) / (count - 1);
    const u = 1 - t;
    const x =
      u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
    const y =
      u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
    const dx =
      3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
    const dy =
      3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
    return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
  });
}

function MetalDefs({ ids }: { ids: { silver: string; hammer: string } }) {
  return (
    <defs>
      <linearGradient id={ids.silver} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f7f6f2" />
        <stop offset="0.42" stopColor="#b7b5ad" />
        <stop offset="0.52" stopColor="#f3f2ec" />
        <stop offset="1" stopColor="#8f8c84" />
      </linearGradient>
      <filter id={ids.hammer} x="-8%" y="-8%" width="116%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
        <feColorMatrix
          in="noise"
          type="matrix"
          values="0 0 0 0 0.45  0 0 0 0 0.44  0 0 0 0 0.4  0 0 0 0.28 0"
          result="grain"
        />
        <feComposite in="grain" in2="SourceAlpha" operator="in" result="masked" />
        <feBlend in="SourceGraphic" in2="masked" mode="multiply" />
      </filter>
    </defs>
  );
}

function Driver({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#141311" />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke="#3a342e" strokeWidth="7" />
    </g>
  );
}

function Front({
  stroke,
  filter,
  rim,
}: {
  stroke: string;
  filter: string;
  rim: boolean;
}) {
  const p0 = { x: 156, y: 360 };
  const p1 = { x: 70, y: 36 };
  const p2 = { x: 570, y: 36 };
  const p3 = { x: 484, y: 360 };
  const band = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`;
  const squares = along(p0, p1, p2, p3, 0.42, 0.58, 5);

  if (rim) {
    return (
      <g fill="none" stroke={stroke} strokeWidth="2">
        <path d={band} />
        <circle cx="156" cy="430" r="108" />
        <circle cx="484" cy="430" r="108" />
        <circle cx="156" cy="430" r="74" />
        <circle cx="484" cy="430" r="74" />
      </g>
    );
  }

  return (
    <g>
      <path
        d={band}
        fill="none"
        stroke={stroke}
        strokeWidth="30"
        strokeLinecap="round"
        filter={filter}
      />
      <g>
        {squares.map((square) => (
          <rect
            key={`${square.x.toFixed(1)}`}
            x={square.x - 4.5}
            y={square.y - 4.5}
            width="9"
            height="9"
            fill="#141311"
            transform={`rotate(${square.angle} ${square.x} ${square.y})`}
          />
        ))}
      </g>
      <g filter={filter}>
        <circle cx="156" cy="430" r="108" fill="none" stroke={stroke} strokeWidth="52" />
        <circle cx="484" cy="430" r="108" fill="none" stroke={stroke} strokeWidth="52" />
      </g>
      <circle cx="156" cy="430" r="78" fill="none" stroke="#2a2824" strokeWidth="18" />
      <circle cx="484" cy="430" r="78" fill="none" stroke="#2a2824" strokeWidth="18" />
      <Driver cx={156} cy={430} r={54} />
      <Driver cx={484} cy={430} r={54} />
    </g>
  );
}

function Side({ stroke, filter, ink }: { stroke: string; filter: string; ink: string }) {
  return (
    <g>
      <path
        d="M150 300 C 150 70, 230 28, 340 120"
        fill="none"
        stroke={stroke}
        strokeWidth="36"
        strokeLinecap="round"
      />
      <circle cx="340" cy="120" r="18" fill={stroke} />
      <circle cx="150" cy="390" r="120" fill="none" stroke={stroke} strokeWidth="50" filter={filter} />
      <circle cx="150" cy="390" r="90" fill="none" stroke="#2a2824" strokeWidth="18" />
      <Driver cx={150} cy={390} r={64} />
      <path d="M188 250 H300" fill="none" stroke={ink} strokeWidth="1" />
      <text x="308" y="254" fill={ink} fontFamily="Cinzel, Palatino, serif" fontSize="14">
        NO SEAM
      </text>
    </g>
  );
}

function Leader({
  x1,
  y,
  label,
  ink,
}: {
  x1: number;
  y: number;
  label: string;
  ink: string;
}) {
  return (
    <g fill={ink} stroke={ink} strokeWidth="1">
      <path d={`M ${x1} ${y} H 470`} />
      <text
        x="482"
        y={y + 4}
        fill={ink}
        stroke="none"
        fontFamily="Cinzel, Palatino, serif"
        fontSize="13"
      >
        {label}
      </text>
    </g>
  );
}

function Section({ stroke, ink }: { stroke: string; ink: string }) {
  return (
    <g>
      <rect x="70" y="78" width="250" height="28" fill={stroke} />
      <rect x="70" y="78" width="28" height="250" fill={stroke} />
      <rect x="70" y="300" width="250" height="28" fill={stroke} />
      <rect x="108" y="150" width="58" height="96" fill="#111" />
      <rect x="174" y="172" width="22" height="52" fill="#6a675f" />
      <path d="M178 184 H192 M178 196 H192 M178 208 H192" stroke={ink} strokeWidth="1.2" />
      <path d="M214 130 Q270 198 214 276" fill="none" stroke={ink} strokeWidth="3" />
      <rect x="292" y="112" width="26" height="36" fill="#2a2824" />
      <rect x="292" y="258" width="26" height="36" fill="#2a2824" />
      <Leader x1={160} y={92} label="ALUMINUM" ink={ink} />
      <Leader x1={248} y={175} label="DIAPHRAGM" ink={ink} />
      <Leader x1={196} y={198} label="COIL" ink={ink} />
      <Leader x1={150} y={230} label="MAGNET" ink={ink} />
      <Leader x1={292} y={276} label="PAD" ink={ink} />
    </g>
  );
}

const boxes: Record<View, string> = {
  front: '0 0 640 600',
  side: '0 0 480 560',
  section: '0 0 680 400',
  rim: '0 0 640 600',
};

export function Headphone({ view, title, decorative = false }: HeadphoneProps): ReactNode {
  const raw = useId().replace(/:/g, '');
  const ids = { silver: `${raw}-silver`, hammer: `${raw}-hammer` };
  const stroke = view === 'rim' ? '#e7e4da' : `url(#${ids.silver})`;
  const filter = view === 'rim' ? '' : `url(#${ids.hammer})`;
  const ink = view === 'side' ? '#f3efe6' : '#111111';

  return (
    <svg
      viewBox={boxes[view]}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative ? true : undefined}
      className="block h-auto w-full"
    >
      {decorative ? null : <title>{title}</title>}
      {view === 'rim' ? null : <MetalDefs ids={ids} />}
      {view === 'front' || view === 'rim' ? (
        <Front stroke={stroke} filter={filter} rim={view === 'rim'} />
      ) : null}
      {view === 'side' ? <Side stroke={stroke} filter={filter} ink={ink} /> : null}
      {view === 'section' ? <Section stroke={stroke} ink={ink} /> : null}
    </svg>
  );
}
