import { Button } from '@nauilabs/ui/components/button';

export function SiteHeader({
  soundOn,
  onSound,
  light = 0,
}: {
  soundOn: boolean;
  onSound(on: boolean): void;
  light?: number;
}) {
  const day = light >= 0.62;
  const halfLit = light >= 0.38 && !day;
  return (
    <header
      className={`absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-2 sm:px-12 lg:py-7 ${day ? 'text-coffee' : 'text-cream'}`}
    >
      <a
        href="#make"
        className={`rounded-sm font-display text-2xl ${halfLit ? 'bg-dawn-deep [box-shadow:0_0_0_4px_var(--color-dawn-deep)]' : ''}`}
      >
        First Light
      </a>
      <Button
        variant="ghost"
        className={`min-h-11 ${day ? 'text-coffee hover:bg-day-mid hover:text-coffee' : 'text-cream hover:bg-dawn-mid hover:text-cream'} ${halfLit ? 'bg-dawn-deep' : ''}`}
        aria-pressed={soundOn}
        onClick={() => onSound(!soundOn)}
      >
        Sound {soundOn ? 'on' : 'off'}
      </Button>
    </header>
  );
}
