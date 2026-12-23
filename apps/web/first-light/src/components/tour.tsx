import { useEffect, useRef } from 'react';
import {
  RadioGroup,
  RadioGroupItem,
} from '@nauilabs/ui/components/radio-group';
import { HOODS, type HoodId } from '#lib/hoods';
import type { ViewName } from '../stage/camera';

const stops: {
  view: Exclude<ViewName, 'hero'>;
  title: string;
  copy: string;
}[] = [
  {
    view: 'lever',
    title: 'The lever.',
    copy: 'Your arm sets the pressure. Pull it all the way for a strong push, or part way for a gentle one.',
  },
  {
    view: 'spring',
    title: 'The spring.',
    copy: 'Let go and a spring does the work, easing off as the coffee pours. That is why the lever rises by itself.',
  },
  {
    view: 'glass',
    title: 'The glass.',
    copy: 'No paper cup and no hidden parts. You watch the colour change and decide when to stop.',
  },
  { view: 'hood', title: 'The hood.', copy: 'Pick your glass.' },
];

export function Tour({
  hood,
  onHood,
  onView,
}: {
  hood: HoodId;
  onHood(hood: HoodId): void;
  onView(view: ViewName): void;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible)
          onView((visible.target as HTMLElement).dataset.view as ViewName);
      },
      { rootMargin: '-25% 0px -35% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    root.current
      ?.querySelectorAll('[data-view]')
      .forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [onView]);
  return (
    <section
      ref={root}
      aria-labelledby="tour-title"
      className="relative text-coffee"
    >
      <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-12 md:py-0">
        <h2
          id="tour-title"
          className="max-w-md rounded-md bg-paper p-6 text-5xl sm:text-6xl md:min-h-[50vh] md:bg-transparent md:p-0 md:pt-32"
        >
          Built to be pulled.
        </h2>
        {stops.map((stop) => (
          <article
            key={stop.view}
            data-view={stop.view}
            className="mt-5 rounded-md bg-paper p-6 text-coffee shadow-lg md:ml-auto md:mt-0 md:flex md:min-h-[85vh] md:w-[38%] md:items-center md:bg-paper/95 md:p-8"
          >
            <div>
              <h3 className="text-4xl">{stop.title}</h3>
              <p className="mt-4 text-lg leading-relaxed text-muted-coffee">
                {stop.copy}
              </p>
              {stop.view === 'hood' && (
                <RadioGroup
                  aria-label="Hood glass"
                  value={hood}
                  onValueChange={(value) => onHood(value as HoodId)}
                  className="mt-6 flex flex-row gap-5"
                >
                  {(Object.keys(HOODS) as HoodId[]).map((id) => (
                    <label
                      key={id}
                      className="flex min-h-11 cursor-pointer items-center gap-2"
                    >
                      <RadioGroupItem value={id} aria-label={HOODS[id].name} />
                      <span>{HOODS[id].name}</span>
                    </label>
                  ))}
                </RadioGroup>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
