import { useCallback, useEffect, useState } from 'react';
import { Hero } from '#components/hero';
import { Mornings } from '#components/mornings';
import { Reserve } from '#components/reserve';
import { SiteFooter } from '#components/site-footer';
import { SiteHeader } from '#components/site-header';
import { StageSlot } from '#components/stage-slot';
import { Tour } from '#components/tour';
import type { HoodId } from '#lib/hoods';
import { usePourState } from '#hooks/use-pour';
import { createPour, sceneDaylight } from '#lib/pour';
import { setEnabled } from '#lib/sound';
import type { ViewName } from './stage/camera';

export function App() {
  const [pour] = useState(createPour);
  const state = usePourState(pour);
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
      <SiteHeader
        soundOn={soundOn}
        onSound={onSound}
        light={sceneDaylight(state, reducedMotion)}
      />
      <div
        className="relative [--hero-height:max(35.5rem,100svh)] [--scene-top:13.75rem] [--scene-bottom:12.5rem] data-[done=true]:[--scene-top:19rem] data-[done=true]:[--scene-bottom:7rem] max-lg:[@media(max-height:700px)]:data-[pouring=true]:[--scene-top:6rem] lg:[--hero-height:900px] lg:[--scene-top:0px] lg:[--scene-bottom:0px] lg:data-[done=true]:[--scene-top:0px] lg:data-[done=true]:[--scene-bottom:0px]"
        data-done={state.phase === 'done'}
        data-pouring={state.phase === 'pouring'}
      >
        <div className="sticky top-[calc(-1*var(--scene-top))] h-(--hero-height)">
          <StageSlot
            pour={pour}
            view={view}
            hood={hood}
            reducedMotion={reducedMotion}
          />
        </div>
        <div className="mt-[calc(-1*var(--hero-height))]">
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
