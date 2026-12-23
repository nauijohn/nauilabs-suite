import { useState } from 'react';
import { Hero } from '#components/hero';
import { SiteHeader } from '#components/site-header';
import { setEnabled } from '#lib/sound';

export function App() {
  const [soundOn, setSoundOn] = useState(false);
  const onSound = (on: boolean) => {
    setSoundOn(on);
    setEnabled(on);
  };
  return (
    <main>
      <SiteHeader soundOn={soundOn} onSound={onSound} />
      <Hero />
    </main>
  );
}
