import { describe, expect, it } from 'vitest';
import {
  buildGameShareText,
  clearGameStorage,
  computeStreaksFromDates,
  GAME_STORAGE_KEY,
  getDailyCompletion,
  getModeStats,
  loadGameStorage,
  recordDailyCompletion,
  type StorageLike,
} from '../../src/game';

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('Daily Game storage & streak logic', () => {
  it('computes consecutive streaks, best streaks, and broken streaks accurately', () => {
    // 3 consecutive days ending today
    expect(
      computeStreaksFromDates(['2026-12-14', '2026-12-15', '2026-12-16'], '2026-12-16')
    ).toEqual({
      currentStreak: 3,
      bestStreak: 3,
      lastCompletedDate: '2026-12-16',
    });

    // Yesterday still keeps the active streak alive before today is played
    expect(
      computeStreaksFromDates(['2026-12-14', '2026-12-15'], '2026-12-16')
    ).toEqual({
      currentStreak: 2,
      bestStreak: 2,
      lastCompletedDate: '2026-12-15',
    });

    // Missing a full day resets currentStreak to 0 while preserving bestStreak
    expect(
      computeStreaksFromDates(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-16')
    ).toEqual({
      currentStreak: 0,
      bestStreak: 3,
      lastCompletedDate: '2026-12-14',
    });

    // Older longer streak + newer shorter streak
    expect(
      computeStreaksFromDates(
        ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-15', '2026-12-16'],
        '2026-12-16'
      )
    ).toEqual({
      currentStreak: 2,
      bestStreak: 4,
      lastCompletedDate: '2026-12-16',
    });
  });

  it('persists daily completions idempotently per mode and tracks streaks independently', () => {
    const storage = createMemoryStorage();

    recordDailyCompletion(
      {
        dateKey: '2026-12-15',
        mode: 'higher_lower',
        score: 4,
        total: 5,
        results: [true, true, false, true, true],
        completedAt: '2026-12-15T10:00:00Z',
      },
      storage
    );

    recordDailyCompletion(
      {
        dateKey: '2026-12-16',
        mode: 'higher_lower',
        score: 5,
        total: 5,
        results: [true, true, true, true, true],
        completedAt: '2026-12-16T09:00:00Z',
      },
      storage
    );

    // Duplicate record for the same date must not double-count
    recordDailyCompletion(
      {
        dateKey: '2026-12-16',
        mode: 'higher_lower',
        score: 2,
        total: 5,
        results: [true, true, false, false, false],
        completedAt: '2026-12-16T11:00:00Z',
      },
      storage
    );

    const hlStats = getModeStats('higher_lower', '2026-12-16', storage);
    const cmStats = getModeStats('curve_mystery', '2026-12-16', storage);

    expect(hlStats.gamesPlayed).toBe(2);
    expect(hlStats.currentStreak).toBe(2);
    expect(hlStats.bestStreak).toBe(2);
    expect(hlStats.totalCorrect).toBe(9);
    expect(hlStats.totalRounds).toBe(10);

    expect(cmStats.gamesPlayed).toBe(0);
    expect(cmStats.currentStreak).toBe(0);

    const saved = getDailyCompletion('higher_lower', '2026-12-16', storage);
    expect(saved?.score).toBe(5);

    expect(clearGameStorage(storage)).toBe(true);
    expect(getModeStats('higher_lower', '2026-12-16', storage).gamesPlayed).toBe(0);
  });

  it('handles corrupted JSON and unavailable/throwing storage gracefully', () => {
    const storage = createMemoryStorage();
    storage.setItem(GAME_STORAGE_KEY, '{corrupted-json');

    const recovered = loadGameStorage(storage);
    expect(recovered.higher_lower.gamesPlayed).toBe(0);
    expect(recovered.curve_mystery.gamesPlayed).toBe(0);

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    expect(loadGameStorage(throwingStorage).higher_lower.gamesPlayed).toBe(0);
    expect(
      recordDailyCompletion(
        {
          dateKey: '2026-12-16',
          mode: 'curve_mystery',
          score: 3,
          total: 3,
          results: [true, true, true],
          completedAt: '2026-12-16T10:00:00Z',
        },
        throwingStorage
      ).curve_mystery.gamesPlayed
    ).toBe(1);
  });
});

describe('Wordle-style share text generator', () => {
  it('generates clean EN and ES share text for Higher / Lower daily', () => {
    const summary = {
      mode: 'higher_lower' as const,
      kind: 'daily' as const,
      dateKey: '2026-12-16',
      score: 4,
      total: 5,
      results: [true, true, false, true, true],
      streak: 3,
    };

    expect(buildGameShareText(summary, 'en')).toBe(
      [
        'OneStats Atlas Daily — 2026-12-16',
        'Higher / Lower: 4/5',
        '🟩🟩🟥🟩🟩',
        'Streak: 3',
      ].join('\n')
    );

    expect(buildGameShareText(summary, 'es')).toBe(
      [
        'OneStats Atlas Diario — 2026-12-16',
        'Mayor o Menor: 4/5',
        '🟩🟩🟥🟩🟩',
        'Racha: 3',
      ].join('\n')
    );
  });

  it('generates clean EN and ES share text for Curve Mystery (daily & practice)', () => {
    const dailyTextEn = buildGameShareText(
      {
        mode: 'curve_mystery',
        kind: 'daily',
        dateKey: '2026-12-16',
        score: 3,
        total: 3,
        results: [true, true, true],
      },
      'en'
    );

    expect(dailyTextEn).toBe(
      [
        'OneStats Atlas Daily — 2026-12-16',
        'Curve Mystery: 3/3',
        '🟩🟩🟩',
      ].join('\n')
    );

    const practiceTextEs = buildGameShareText(
      {
        mode: 'curve_mystery',
        kind: 'practice',
        dateKey: 'practice',
        score: 2,
        total: 3,
        results: [true, false, true],
        streak: 5,
      },
      'es'
    );

    expect(practiceTextEs).toBe(
      [
        'OneStats Atlas Práctica',
        'Misterio de Curvas: 2/3',
        '🟩🟥🟩',
      ].join('\n')
    );
  });
});
