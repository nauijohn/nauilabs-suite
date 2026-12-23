import { Button } from '@nauilabs/ui/components/button';

export function SiteHeader({
  soundOn,
  onSound,
}: {
  soundOn: boolean;
  onSound(on: boolean): void;
}) {
  return (
    <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1440px] items-center justify-between px-5 py-7 text-cream sm:px-12">
      <a href="#make" className="rounded-sm font-display text-2xl">
        First Light
      </a>
      <Button
        variant="ghost"
        className="min-h-11 text-cream hover:bg-dawn-mid hover:text-cream"
        aria-pressed={soundOn}
        onClick={() => onSound(!soundOn)}
      >
        Sound {soundOn ? 'on' : 'off'}
      </Button>
    </header>
  );
}
