import { useId } from 'react';
import { Button } from '@nauilabs/ui/components/button';
import type { PourStore } from '#lib/pour';
import type { Taste } from '#lib/shot';

const recipes: {
  taste: Taste;
  grind: number;
  grams: number;
  description: string;
}[] = [
  {
    taste: 'sour',
    grind: 9,
    grams: 30,
    description:
      'Coarse grounds. Water rushes through before the sweetness arrives.',
  },
  {
    taste: 'balanced',
    grind: 4,
    grams: 36,
    description: 'Even grounds and even flow. Stop in the sweet spot.',
  },
  {
    taste: 'bitter',
    grind: 4,
    grams: 60,
    description:
      'The same even grounds, with water lingering for the harsh notes.',
  },
  {
    taste: 'uneven',
    grind: 1,
    grams: 36,
    description: 'Fine grounds clog, so water finds a few fast channels.',
  },
];
const puckShape = 'M5 16h100l-8 68H13Z';
const flowPaths: Record<Taste, string[]> = {
  sour: ['M34 1V96', 'M76 1V96'],
  balanced: ['M31 7V91', 'M55 7V91', 'M79 7V91'],
  bitter: ['M31 19V86', 'M55 19V86', 'M79 19V86'],
  uneven: ['M62 2C63 22 48 28 50 43S76 65 61 94'],
};

export function PuckDiagram({ taste }: { taste: Taste }) {
  const id = useId();
  const coarse = taste === 'sour';
  const fine = taste === 'uneven';
  const slow = taste === 'bitter';
  const columns = fine ? 16 : coarse ? 4 : 7;
  const rows = fine ? 10 : coarse ? 3 : 5;
  const spacing = fine ? 7 : coarse ? 27 : 15;
  return (
    <svg
      viewBox="0 0 110 100"
      className="h-28 w-full"
      role="img"
      aria-label={`${taste} coffee puck cross-section`}
    >
      <defs>
        <clipPath id={`${id}-bed`}>
          <path d={puckShape} />
        </clipPath>
        <marker
          id={`${id}-arrow`}
          markerUnits="userSpaceOnUse"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0 0 8 4 0 8Z" fill="#276471" />
        </marker>
      </defs>
      <g clipPath={`url(#${id}-bed)`}>
        <path d={puckShape} fill={fine ? '#875b38' : '#ecd7ac'} />
        {Array.from({ length: columns * rows }, (_, index) => {
          const row = Math.floor(index / columns);
          const x = (index % columns) * spacing + ((row % 2) * spacing) / 2;
          const y = 22 + row * (fine ? 7 : coarse ? 25 : 14);
          const fill = index % 3 === 0 ? '#c38d56' : '#754526';
          return coarse ? (
            <path
              key={index}
              d="M-8-4 -1-10 8-8 11 1 4 9 -6 7Z"
              transform={`translate(${x} ${y}) rotate(${index * 29})`}
              fill={fill}
            />
          ) : (
            <circle
              key={index}
              cx={x}
              cy={y}
              r={fine ? 2.4 : 4.5}
              fill={fill}
            />
          );
        })}
        {slow && (
          <path
            d="M5 16h100v18q-25 5-50 0t-50 0Z"
            fill="#9bc4c9"
            fillOpacity=".9"
          />
        )}
      </g>
      <path d={puckShape} fill="none" stroke="currentColor" strokeWidth="2" />
      {fine && (
        <path
          d={flowPaths.uneven[0]}
          fill="none"
          stroke="#fffaf0"
          strokeWidth="11"
        />
      )}
      {flowPaths[taste].map((path) => (
        <path
          key={path}
          d={path}
          fill="none"
          stroke="#276471"
          strokeWidth={coarse || fine ? 5 : 2.5}
          strokeDasharray={slow ? '2 6' : undefined}
          strokeLinecap="round"
          markerEnd={`url(#${id}-arrow)`}
        />
      ))}
    </svg>
  );
}

export function Mornings({
  pour,
  onRecipe,
}: {
  pour: PourStore;
  onRecipe?(grams: number): void;
}) {
  const tryRecipe = (grind: number, grams: number) => {
    if (
      pour.getState().phase === 'pulling' ||
      pour.getState().phase === 'pouring'
    )
      return;
    pour.prepare(grind, 1);
    onRecipe?.(grams);
    document.getElementById('make')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
    window.setTimeout(() => document.getElementById('pull-lever')?.focus(), 0);
  };
  return (
    <section
      aria-labelledby="mornings-title"
      className="bg-mornings px-5 py-24 text-cream sm:px-12"
    >
      <div className="mx-auto max-w-[1440px]">
        <h2 id="mornings-title" className="max-w-3xl text-5xl sm:text-6xl">
          Same beans. Four mornings.
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {recipes.map((recipe) => (
            <article
              key={recipe.taste}
              className="rounded-md bg-paper p-6 text-coffee"
            >
              <PuckDiagram taste={recipe.taste} />
              <h3 className="mt-5 text-3xl capitalize">{recipe.taste}</h3>
              <p className="mt-3 min-h-24 leading-relaxed text-muted-coffee">
                {recipe.description}
              </p>
              <p className="mt-5 text-sm font-semibold">
                Grind {recipe.grind} · Full pull · Take the glass at{' '}
                {recipe.grams} g
              </p>
              <Button
                variant="outline"
                className="mt-5 min-h-11 w-full"
                onClick={() => tryRecipe(recipe.grind, recipe.grams)}
              >
                Try {recipe.taste[0].toUpperCase() + recipe.taste.slice(1)}
              </Button>
            </article>
          ))}
        </div>
        <p className="mt-10 max-w-3xl leading-relaxed text-cream/85">
          The numbers follow a{' '}
          <a
            className="underline underline-offset-4"
            href="https://doi.org/10.1016/j.matt.2019.12.019"
          >
            published study of espresso extraction
          </a>
          , simplified for this page. Real coffee varies, and your own taste
          wins.
        </p>
      </div>
    </section>
  );
}
