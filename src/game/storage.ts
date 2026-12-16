import { getPreviousDateKey, getTodayDateKey, isValidDateKey } from './daily';
import type {
  DailyCompletionRecord,
  GameMode,
  GameStorageState,
  ModeStats,
} from './types';

export const GAME_STORAGE_KEY = 'onestats-atlas:daily-game:v1';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface StreakSummary {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage !== undefined) {
    return storage;
  }
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createEmptyModeStats(mode: GameMode): ModeStats {
  return {
    mode,
    gamesPlayed: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    totalCorrect: 0,
    totalRounds: 0,
    history: {},
  };
}

export function createEmptyGameStorageState(): GameStorageState {
  return {
    version: 1,
    higher_lower: createEmptyModeStats('higher_lower'),
    curve_mystery: createEmptyModeStats('curve_mystery'),
  };
}

/**
 * Computes current streak, best streak, and last completed date from a set of
 * YYYY-MM-DD date keys. When `referenceDateKey` is supplied, the current streak
 * is active only if the latest completion is on `referenceDateKey`, the day before,
 * or later (to avoid penalizing timezone offsets).
 */
export function computeStreaksFromDates(
  dateKeys: readonly string[],
  referenceDateKey?: string
): StreakSummary {
  const uniqueSorted = Array.from(
    new Set(dateKeys.filter((d) => isValidDateKey(d)))
  ).sort();

  if (uniqueSorted.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      lastCompletedDate: null,
    };
  }

  let bestStreak = 1;
  let running = 1;

  for (let i = 1; i < uniqueSorted.length; i += 1) {
    const prevExpected = getPreviousDateKey(uniqueSorted[i]);
    if (uniqueSorted[i - 1] === prevExpected) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
  }

  const lastCompletedDate = uniqueSorted[uniqueSorted.length - 1];
  let currentStreak = running;

  if (referenceDateKey && isValidDateKey(referenceDateKey)) {
    const yesterday = getPreviousDateKey(referenceDateKey);
    if (lastCompletedDate < yesterday) {
      currentStreak = 0;
    }
  }

  return {
    currentStreak,
    bestStreak,
    lastCompletedDate,
  };
}

function recomputeModeStats(
  mode: GameMode,
  history: Record<string, DailyCompletionRecord>,
  referenceDateKey?: string
): ModeStats {
  const validRecords = Object.values(history).filter(
    (rec) =>
      rec &&
      rec.mode === mode &&
      isValidDateKey(rec.dateKey) &&
      typeof rec.score === 'number' &&
      typeof rec.total === 'number' &&
      Array.isArray(rec.results)
  );

  const normalizedHistory: Record<string, DailyCompletionRecord> = {};
  let totalCorrect = 0;
  let totalRounds = 0;

  for (const rec of validRecords) {
    normalizedHistory[rec.dateKey] = rec;
    totalCorrect += rec.score;
    totalRounds += rec.total;
  }

  const streaks = computeStreaksFromDates(
    Object.keys(normalizedHistory),
    referenceDateKey
  );

  return {
    mode,
    gamesPlayed: validRecords.length,
    currentStreak: streaks.currentStreak,
    bestStreak: streaks.bestStreak,
    lastCompletedDate: streaks.lastCompletedDate,
    totalCorrect,
    totalRounds,
    history: normalizedHistory,
  };
}

/**
 * Safely loads persisted daily game state from localStorage (or custom StorageLike).
 * Returns an empty initialized state if storage is unavailable or corrupted.
 */
export function loadGameStorage(
  storage?: StorageLike | null,
  referenceDateKey?: string
): GameStorageState {
  const target = resolveStorage(storage);
  if (!target) {
    return createEmptyGameStorageState();
  }

  try {
    const raw = target.getItem(GAME_STORAGE_KEY);
    if (!raw) {
      return createEmptyGameStorageState();
    }
    const parsed = JSON.parse(raw) as Partial<GameStorageState> | null;
    if (!parsed || typeof parsed !== 'object') {
      return createEmptyGameStorageState();
    }

    const hlHistory =
      parsed.higher_lower && typeof parsed.higher_lower.history === 'object'
        ? parsed.higher_lower.history
        : {};
    const cmHistory =
      parsed.curve_mystery && typeof parsed.curve_mystery.history === 'object'
        ? parsed.curve_mystery.history
        : {};

    return {
      version: 1,
      higher_lower: recomputeModeStats('higher_lower', hlHistory, referenceDateKey),
      curve_mystery: recomputeModeStats('curve_mystery', cmHistory, referenceDateKey),
    };
  } catch {
    return createEmptyGameStorageState();
  }
}

/**
 * Safely persists daily game state to localStorage (or custom StorageLike).
 * Returns true on success, false if storage is unavailable or throws.
 */
export function saveGameStorage(
  state: GameStorageState,
  storage?: StorageLike | null
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    target.setItem(GAME_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Records a completed daily challenge for a given mode and dateKey.
 * Idempotent per (mode, dateKey) so replaying the same daily does not inflate streaks.
 */
export function recordDailyCompletion(
  record: DailyCompletionRecord,
  storage?: StorageLike | null
): GameStorageState {
  if (!isValidDateKey(record.dateKey)) {
    throw new Error(`Invalid dateKey: "${record.dateKey}". Expected YYYY-MM-DD.`);
  }

  const state = loadGameStorage(storage);
  const currentModeStats = state[record.mode];
  const nextHistory: Record<string, DailyCompletionRecord> = {
    ...currentModeStats.history,
  };

  if (!nextHistory[record.dateKey]) {
    nextHistory[record.dateKey] = {
      ...record,
      results: record.results.slice(),
      cluesUsedPerRound: record.cluesUsedPerRound
        ? record.cluesUsedPerRound.slice()
        : undefined,
    };
  }

  const updatedModeStats = recomputeModeStats(
    record.mode,
    nextHistory,
    record.dateKey
  );

  const nextState: GameStorageState = {
    ...state,
    [record.mode]: updatedModeStats,
  };

  saveGameStorage(nextState, storage);
  return nextState;
}

/**
 * Returns the saved completion record for a specific mode and YYYY-MM-DD dateKey,
 * or null if that daily challenge has not been completed.
 */
export function getDailyCompletion(
  mode: GameMode,
  dateKey: string,
  storage?: StorageLike | null
): DailyCompletionRecord | null {
  const state = loadGameStorage(storage);
  return state[mode].history[dateKey] ?? null;
}

/**
 * Returns up-to-date stats and streak counters for a given mode relative to `todayDateKey`.
 */
export function getModeStats(
  mode: GameMode,
  todayDateKey: string = getTodayDateKey(),
  storage?: StorageLike | null
): ModeStats {
  const state = loadGameStorage(storage, todayDateKey);
  return state[mode];
}

/**
 * Clears all persisted daily game history and streaks.
 */
export function clearGameStorage(storage?: StorageLike | null): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }
  try {
    if (target.removeItem) {
      target.removeItem(GAME_STORAGE_KEY);
    } else {
      target.setItem(GAME_STORAGE_KEY, JSON.stringify(createEmptyGameStorageState()));
    }
    return true;
  } catch {
    return false;
  }
}
