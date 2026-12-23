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
const grains = [
  [18, 22],
  [39, 16],
  [62, 24],
  [84, 15],
  [25, 44],
  [50, 42],
  [75, 47],
  [94, 37],
  [14, 66],
  [40, 64],
  [65, 67],
  [88, 62],
];

export function PuckDiagram({ taste }: { taste: Taste }) {
  const fine = taste === 'uneven';
  return (
    <svg
      viewBox="0 0 110 100"
      className="h-28 w-full"
      role="img"
      aria-label={`${taste} coffee puck cross-section`}
    >
      <path
        d="M5 8h100l-8 80H13Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      {grains.map(([x, y], index) => (
        <circle
          key={index}
          cx={x}
          cy={y}
          r={fine ? 3.5 : 6}
          fill={index % 3 === 0 ? '#f7cb68' : '#b97b42'}
        />
      ))}
      {[25, 55, 85].map((x, index) => (
        <path
          key={x}
          d={`M${x} 0v${taste === 'bitter' ? 98 : 82}`}
          stroke="#9ed9df"
          strokeWidth={fine && index !== 1 ? 1 : 3}
          strokeDasharray={taste === 'bitter' ? '3 5' : undefined}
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
