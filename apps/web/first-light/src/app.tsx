import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Hero } from '#components/hero';
import { Mornings } from '#components/mornings';
import { Reserve } from '#components/reserve';
import { SiteFooter } from '#components/site-footer';
import { SiteHeader } from '#components/site-header';
import { StageSlot } from '#components/stage-slot';
import { Tour } from '#components/tour';
import type { HoodId } from '#lib/hoods';
import { createPour } from '#lib/pour';
import { setEnabled } from '#lib/sound';
import type { ViewName } from './stage/camera';

export function App() {
  const [pour] = useState(createPour);
  const state = useSyncExternalStore(
    pour.subscribe,
    pour.getState,
    pour.getState,
  );
  const [soundOn, setSoundOn] = useState(false);
  const [view, setView] = useState<ViewName>('hero');
  const [hood, setHood] = useState<HoodId>('amber');
  const [recipe, setRecipe] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const onSound = (on: boolean) => {
    setSoundOn(on);
    setEnabled(on);
  };
  const onView = useCallback((next: ViewName) => setView(next), []);
  return (
    <main>
      <SiteHeader soundOn={soundOn} onSound={onSound} dawned={state.dawned} />
      <div className="relative">
        <div className="sticky top-0 h-[850px] sm:h-[900px]">
          <StageSlot
            pour={pour}
            view={view}
            hood={hood}
            reducedMotion={reducedMotion}
          />
        </div>
        <div className="-mt-[850px] sm:-mt-[900px]">
          <Hero pour={pour} recipe={recipe} />
          <Tour hood={hood} onHood={setHood} onView={onView} />
        </div>
      </div>
      <Mornings pour={pour} onRecipe={setRecipe} />
      <Reserve hood={hood} />
      <SiteFooter />
    </main>
  );
}
