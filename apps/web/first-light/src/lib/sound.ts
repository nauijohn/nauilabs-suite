type SoundName = 'pour' | 'grind' | 'clank' | 'steam';
let enabled = false;
const clips = new Map<SoundName, HTMLAudioElement>();

function clip(name: SoundName): HTMLAudioElement {
  let audio = clips.get(name);
  if (!audio) {
    audio = new Audio(`/sounds/${name}.mp3`);
    audio.volume = name === 'steam' ? 0.35 : 0.65;
    clips.set(name, audio);
  }
  return audio;
}

export function setEnabled(on: boolean) {
  enabled = on;
  if (!on)
    clips.forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
    });
}
export function play(name: 'grind' | 'clank' | 'steam') {
  if (!enabled || document.hidden) return;
  const audio = clip(name);
  audio.currentTime = 0;
  void audio.play().catch(() => undefined);
}
export function startPour() {
  if (!enabled || document.hidden) return;
  const audio = clip('pour');
  audio.loop = true;
  void audio.play().catch(() => undefined);
}
export function stopPour() {
  const audio = clips.get('pour');
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clips.forEach((audio) => audio.pause());
  });
