import { BRAND } from '#lib/brand';

export function SiteFooter() {
  return (
    <footer className="mx-auto flex max-w-360 flex-wrap justify-between gap-x-6 gap-y-3 px-4 py-8 text-sm text-muted-foreground sm:px-8 lg:px-12">
      <p>
        <span className="font-extrabold text-foreground">
          {BRAND} Moving Co.
        </span>{' '}
        · A fictional moving company demo.
      </p>
      <p className="flex flex-wrap gap-x-3 gap-y-1">
        <a
          className="underline underline-offset-3"
          href="https://opengameart.org/content/furniture-kit"
        >
          Furniture by Kenney
        </a>
        <a
          className="underline underline-offset-3"
          href="https://opengameart.org/content/100-cc0-metal-and-wood-sfx"
        >
          Sound credits
        </a>
      </p>
    </footer>
  );
}
