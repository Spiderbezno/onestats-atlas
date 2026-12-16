/**
 * Deterministic seeded PRNG (FNV-1a 32-bit hash + Mulberry32)
 * for reproducible Daily Challenges across all clients and runtimes.
 */

export interface PRNG {
  /** Returns a deterministic floating-point number in [0, 1). */
  next: () => number;
  /** Returns a deterministic integer in [min, maxExclusive). */
  nextInt: (min: number, maxExclusive: number) => number;
  /** Picks one deterministic element from a non-empty array. */
  pick: <T>(items: readonly T[]) => T;
  /** Returns a deterministically shuffled shallow copy of the input array. */
  shuffle: <T>(items: readonly T[]) => T[];
  /** Derives an independent deterministic child PRNG from the current seed and salt. */
  fork: (salt: string) => PRNG;
}

/**
 * Hashes a string seed into an unsigned 32-bit integer using FNV-1a.
 */
export function hashSeed(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Creates a deterministic Mulberry32 PRNG from a string or numeric seed.
 */
export function createPRNG(seed: string | number): PRNG {
  const baseSeed = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  const seedLabel = String(seed);
  let state = baseSeed === 0 ? 0x6d2b79f5 : baseSeed;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (min: number, maxExclusive: number): number => {
    if (maxExclusive <= min) {
      return min;
    }
    return min + Math.floor(next() * (maxExclusive - min));
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array.');
    }
    return items[nextInt(0, items.length)];
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(0, i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  };

  const fork = (salt: string): PRNG => createPRNG(`${seedLabel}::${salt}`);

  return { next, nextInt, pick, shuffle, fork };
}
