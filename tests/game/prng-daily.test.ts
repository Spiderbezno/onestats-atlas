import { describe, expect, it } from 'vitest';
import {
  createPRNG,
  createPracticeSeed,
  getDailySeed,
  getPreviousDateKey,
  getTodayDateKey,
  getTodayUtcDateKey,
  hashSeed,
  isValidDateKey,
} from '../../src/game';

describe('PRNG & Daily Seed utilities', () => {
  it('produces identical sequences for the same seed and different sequences for different seeds', () => {
    const a = createPRNG('onestats-atlas:daily:v1:higher_lower:2026-12-16');
    const b = createPRNG('onestats-atlas:daily:v1:higher_lower:2026-12-16');
    const c = createPRNG('onestats-atlas:daily:v1:higher_lower:2026-12-17');

    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    const seqC = Array.from({ length: 12 }, () => c.next());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('shuffles deterministically without mutating the source array', () => {
    const items = ['PRT', 'ESP', 'JPN', 'CAN', 'BRA', 'DEU'];
    const originalCopy = items.slice();

    const rng1 = createPRNG('shuffle-test');
    const rng2 = createPRNG('shuffle-test');

    const shuffled1 = rng1.shuffle(items);
    const shuffled2 = rng2.shuffle(items);

    expect(items).toEqual(originalCopy);
    expect(shuffled1).toEqual(shuffled2);
    expect(shuffled1.slice().sort()).toEqual(originalCopy.slice().sort());
  });

  it('forks independent deterministic streams', () => {
    const root1 = createPRNG('root-seed');
    const root2 = createPRNG('root-seed');

    const forkA1 = root1.fork('round-0');
    const forkA2 = root2.fork('round-0');
    const forkB = root1.fork('round-1');

    expect(forkA1.nextInt(0, 10000)).toBe(forkA2.nextInt(0, 10000));
    expect(hashSeed('root-seed::round-0')).not.toBe(hashSeed('root-seed::round-1'));
    expect(forkA1.next()).not.toBe(forkB.next());
  });

  it('validates YYYY-MM-DD date keys and computes previous calendar dates across boundaries', () => {
    expect(isValidDateKey('2026-12-16')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2026-02-29')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('16-12-2026')).toBe(false);

    expect(getPreviousDateKey('2026-12-16')).toBe('2026-12-15');
    expect(getPreviousDateKey('2026-01-01')).toBe('2025-12-31');
    expect(getPreviousDateKey('2024-03-01')).toBe('2024-02-29');
    expect(getPreviousDateKey('2026-03-01')).toBe('2026-02-28');
  });

  it('formats date keys and builds distinct daily & practice seeds', () => {
    const d = new Date('2026-12-16T12:00:00Z');
    expect(getTodayUtcDateKey(d)).toBe('2026-12-16');
    expect(isValidDateKey(getTodayDateKey(d))).toBe(true);

    const hlSeed = getDailySeed('2026-12-16', 'higher_lower');
    const cmSeed = getDailySeed('2026-12-16', 'curve_mystery');
    expect(hlSeed).not.toBe(cmSeed);

    const p1 = createPracticeSeed('higher_lower');
    const p2 = createPracticeSeed('higher_lower');
    expect(p1).not.toBe(p2);

    const pDeterministic = createPracticeSeed('curve_mystery', 'fixed-nonce');
    expect(pDeterministic).toBe('onestats-atlas:practice:v1:curve_mystery:fixed-nonce');
  });
});
