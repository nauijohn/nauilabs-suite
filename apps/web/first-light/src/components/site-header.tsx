import { Button } from '@nauilabs/ui/components/button';

export function SiteHeader({
  soundOn,
  onSound,
  dawned = false,
}: {
  soundOn: boolean;
  onSound(on: boolean): void;
  dawned?: boolean;
}) {
  return (
    <header
      className={`absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-7 sm:px-12 ${dawned ? 'text-coffee' : 'text-cream'}`}
    >
      <a href="#make" className="rounded-sm font-display text-2xl">
        First Light
      </a>
      <Button
        variant="ghost"
        className={`min-h-11 ${dawned ? 'text-coffee hover:bg-day-mid hover:text-coffee' : 'text-cream hover:bg-dawn-mid hover:text-cream'}`}
        aria-pressed={soundOn}
        onClick={() => onSound(!soundOn)}
      >
        Sound {soundOn ? 'on' : 'off'}
      </Button>
    </header>
  );
}
