import { ArrowUpRight, Volume2 } from 'lucide-react';
import { Switch } from '@nauilabs/ui/components/switch';
import { BRAND } from '#lib/brand';

export function SiteHeader({
  sound,
  toggleSound,
}: {
  sound: boolean;
  toggleSound: (enabled: boolean) => void;
}) {
  return (
    <header className="border-b border-foreground">
      <div className="mx-auto flex min-h-16 max-w-360 items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 text-truck outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span className="font-display text-2xl leading-none tracking-[-.04em] uppercase sm:text-[1.8rem]">
            {BRAND}
          </span>
          <span className="hidden max-w-12 border-l border-border pl-2.5 text-[0.65rem] leading-tight font-extrabold tracking-widest uppercase sm:block">
            Moving Co.
          </span>
        </a>
        <div className="flex items-center gap-3.5 sm:gap-6">
          <div className="flex items-center gap-1.5 text-xs font-bold sm:gap-2">
            <Volume2 className="hidden size-4 sm:block" aria-hidden="true" />
            <label htmlFor="sound">Sound</label>
            <Switch
              id="sound"
              checked={sound}
              onCheckedChange={toggleSound}
              className="ml-1"
            />
          </div>
          <a
            href="#booking"
            className="flex min-h-10 items-center gap-2 border border-foreground bg-primary px-2.5 text-sm font-extrabold outline-offset-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring sm:px-4"
          >
            Book <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
