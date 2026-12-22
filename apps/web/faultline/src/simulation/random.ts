export interface Random {
  next(): number;
  exponential(ratePerSecond: number): number;
  range(min: number, max: number): number;
  pick<T>(values: readonly T[]): T;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRandom(seed: string): Random {
  let state = hashSeed(seed);
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    exponential: (ratePerSecond) => {
      if (!(ratePerSecond > 0)) throw new Error('Arrival rate must be positive.');
      return Math.ceil((-Math.log(1 - next()) / ratePerSecond) * 1000);
    },
    range: (min, max) => min + next() * (max - min),
    pick: (values) => {
      if (!values.length) throw new Error('Cannot pick from an empty collection.');
      return values[Math.floor(next() * values.length)];
    },
  };
}
