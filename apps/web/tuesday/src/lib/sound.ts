export type Sound = 'thud' | 'box' | 'door';

export function createSounds() {
  const sounds = {
    thud: new Audio('/sounds/thud.mp3'),
    box: new Audio('/sounds/box.mp3'),
    door: new Audio('/sounds/door.mp3'),
  };
  return (sound: Sound) => {
    const audio = sounds[sound];
    audio.volume = 0.35;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  };
}
