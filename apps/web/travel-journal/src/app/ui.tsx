import type { ReactNode } from 'react';

const paths = {
  compass: (
    <>
      <path d="M12 2.5v19m-9.5-9.5h19" />
      <path d="m17 7-2.5 7.5L7 17l2.5-7.5L17 7Z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  diagonal: <path d="M6 18 18 6M8 6h10v10" />,
  pin: (
    <>
      <path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  photo: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m3 17 5-4 3 2 4-5 6 6" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M4 10h16M8 3v5m8-5v5" />
    </>
  ),
  edit: (
    <>
      <path d="m15 5 4 4M4 20l4.5-1 12-12a1.4 1.4 0 0 0 0-2l-2-2a1.4 1.4 0 0 0-2 0l-12 12L4 20Z" />
    </>
  ),
  up: <path d="m6 14 6-6 6 6" />,
  down: <path d="m6 10 6 6 6-6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
  share: (
    <>
      <path d="M12 15V3m-4 4 4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  expand: <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" />,
  grip: (
    <>
      <path
        d="M9 6h.01m0 6h.01m0 6h.01M15 6h.01m0 6h.01m0 6h.01"
        strokeWidth="3"
      />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Icon name="compass" size={20} />
      </span>
      Fieldnotes
    </span>
  );
}

export function Header({ children }: { children?: ReactNode }) {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <a href="/" aria-label="Fieldnotes trip library">
          <Brand />
        </a>
        {children}
      </div>
    </header>
  );
}

export function Notice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="shell notice">
      <h1>{title}</h1>
      {children}
    </div>
  );
}
