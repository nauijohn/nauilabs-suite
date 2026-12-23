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
    const elements = root.current?.querySelectorAll('[data-view]');
    elements?.forEach((element) => observer.observe(element));
    const hero = document.getElementById('make');
    if (hero) observer.observe(hero);
    return () => observer.disconnect();
  }, [onView]);
  return (
    <section
      ref={root}
      aria-labelledby="tour-title"
      className="relative text-coffee"
    >
      <div className="mx-auto max-w-[1440px] px-5 pb-12 sm:px-12">
        <h2
          id="tour-title"
          className="ml-auto w-fit max-w-md rounded-md bg-paper p-5 text-4xl sm:text-5xl lg:mt-0 lg:max-w-[29%]"
        >
          Built to be pulled.
        </h2>
        {stops.map((stop) => (
          <article
            key={stop.view}
            data-view={stop.view}
            className="flex min-h-[100svh] items-end justify-end pb-6 lg:min-h-[85vh] lg:items-center"
          >
            <div className="w-full rounded-md bg-paper p-5 shadow-lg sm:max-w-md lg:w-[29%] lg:p-7">
              <h3 className="text-4xl">{stop.title}</h3>
              <p className="mt-4 text-lg leading-relaxed text-muted-coffee">
                {stop.copy}
              </p>
              {stop.view === 'hood' && (
                <RadioGroup
                  aria-label="Hood glass"
                  value={hood}
                  onValueChange={(value) => onHood(value as HoodId)}
                  className="mt-4 flex flex-wrap gap-x-4 gap-y-0"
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
