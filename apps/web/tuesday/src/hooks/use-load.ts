import { useRef, useState } from 'react';
import { ITEMS, PRESETS, type ItemId, type PresetId } from '#lib/items';
import {
  add,
  landing,
  move,
  nudge,
  remove,
  truckFor,
  TRUCKS,
  type Load,
} from '#lib/packing';
import { quote, type Trip } from '#lib/quote';
import type { Sound } from '#lib/sound';

export function trayLanding(load: Load, item: ItemId, x: number) {
  const current = truckFor(load).length;
  for (const { length } of TRUCKS) {
    if (length < current) continue;
    const y = landing(load, item, x, length);
    if (y !== null) return y;
  }
  return null;
}

function buildPreset(preset: PresetId, keyPrefix: string) {
  return PRESETS[preset].items.reduce<Load>((load, item, i) => {
    const next = add(load, item, `${keyPrefix}-${i}`);
    if (!next) throw new Error(`Preset ${preset} does not fit`);
    return next;
  }, []);
}

const FULL = 'The large truck is full. Take something out to add this.';

export function useLoad(play: (sound: Sound) => void) {
  const id = useRef(0);
  const [load, setLoad] = useState<Load>(() => buildPreset('studio', 'studio'));
  const [preset, setPreset] = useState<PresetId | null>('studio');
  const [undoLoad, setUndoLoad] = useState<Load | null>(null);
  const [trip, setTrip] = useState<Trip>({ miles: 10, flights: 0 });
  const [selectedKey, select] = useState<string | null>(null);
  const [notice, setNotice] = useState('Studio loaded.');
  const [animatedKey, setAnimatedKey] = useState<string | null>(null);
  const truck = truckFor(load);

  function edit(next: Load, message: string, item?: ItemId, key?: string) {
    const nextTruck = truckFor(next);
    if (nextTruck.length > truck.length) {
      message = `That needs more room. You're now in the ${nextTruck.id} truck.`;
    } else if (nextTruck.length < truck.length) {
      message = `That fits in the ${nextTruck.id} truck now.`;
    }
    setLoad(next);
    setPreset(null);
    setUndoLoad(null);
    setNotice(message);
    setAnimatedKey(key ?? null);
    if (nextTruck.id !== truck.id) play('door');
    else if (item) play(item === 'box' ? 'box' : 'thud');
  }

  function addItem(item: ItemId, x?: number) {
    const key = `piece-${++id.current}`;
    if (x === undefined) {
      const next = add(load, item, key);
      if (next) edit(next, `${ITEMS[item].label} added.`, item, key);
      else setNotice(FULL);
      return;
    }
    const y = trayLanding(load, item, x);
    if (y === null) {
      setNotice(
        add(load, item, key)
          ? `The ${ITEMS[item].label.toLowerCase()} won't sit safely there.`
          : FULL,
      );
      return;
    }
    edit(
      [...load, { key, item, x, y }],
      `${ITEMS[item].label} added.`,
      item,
      key,
    );
  }

  function relocate(key: string, next: Load | null) {
    const item = load.find((p) => p.key === key)?.item;
    if (!item) return;
    select(key);
    if (!next) {
      setNotice(
        `The ${ITEMS[item].label.toLowerCase()} won't sit safely there.`,
      );
      return;
    }
    if (next === load) {
      setNotice(
        `No space to move the ${ITEMS[item].label.toLowerCase()} that way.`,
      );
      return;
    }
    edit(next, `${ITEMS[item].label} moved.`, item, key);
  }

  return {
    load,
    truck,
    trip,
    quote: quote(load, trip),
    selectedKey,
    notice,
    preset,
    animatedKey,
    add: addItem,
    move: (key: string, x: number) => relocate(key, move(load, key, x)),
    nudge: (key: string, dir: -1 | 1) => relocate(key, nudge(load, key, dir)),
    remove(key: string, nextKey: string | null) {
      const item = load.find((p) => p.key === key);
      if (!item) return;
      edit(remove(load, key), `${ITEMS[item.item].label} removed.`);
      select(nextKey);
    },
    select,
    applyPreset(next: PresetId) {
      if (next === preset) return;
      setUndoLoad(preset === null ? load : null);
      setLoad(buildPreset(next, `preset-${++id.current}`));
      setPreset(next);
      select(null);
      setAnimatedKey(null);
      setNotice(`${PRESETS[next].label} loaded.`);
      play('door');
    },
    canUndo: undoLoad !== null,
    undo() {
      if (!undoLoad) return;
      edit(undoLoad, 'Previous load restored.');
      select(null);
    },
    clear() {
      edit([], 'Truck cleared.');
      select(null);
    },
    setTrip(next: Trip) {
      setTrip(next);
      setNotice('Trip updated.');
    },
  };
}
