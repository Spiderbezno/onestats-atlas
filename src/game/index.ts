export type {
  CurveMysteryChallenge,
  CurveMysteryClue,
  CurveMysteryClueKind,
  CurveMysteryEvaluation,
  CurveMysteryOption,
  CurveMysteryRound,
  CurveMysterySeries,
  DailyCompletionRecord,
  GameLocale,
  GameMode,
  GameSessionKind,
  GameShareSummary,
  GameStorageState,
  HigherLowerChallenge,
  HigherLowerChoice,
  HigherLowerCountry,
  HigherLowerEvaluation,
  HigherLowerRound,
  ModeStats,
} from './types';

export { createPRNG, hashSeed } from './prng';
export type { PRNG } from './prng';

export {
  createPracticeSeed,
  getDailySeed,
  getPreviousDateKey,
  getTodayDateKey,
  getTodayUtcDateKey,
  isValidDateKey,
} from './daily';

export {
  evaluateHigherLowerGuess,
  generateHigherLowerChallenge,
  generateHigherLowerRound,
  HIGHER_LOWER_DAILY_ROUNDS,
} from './higherLower';
export type {
  HigherLowerChallengeOptions,
  HigherLowerRoundExclude,
} from './higherLower';

export {
  CURVE_MYSTERY_DAILY_ROUNDS,
  CURVE_MYSTERY_MIN_INDICATORS,
  CURVE_MYSTERY_MIN_POINTS,
  evaluateCurveMysteryGuess,
  generateCurveMysteryChallenge,
  generateCurveMysteryRound,
  searchCountriesForGuess,
} from './curveQuiz';
export type { CurveMysteryChallengeOptions } from './curveQuiz';

export {
  clearGameStorage,
  computeStreaksFromDates,
  createEmptyGameStorageState,
  createEmptyModeStats,
  GAME_STORAGE_KEY,
  getDailyCompletion,
  getModeStats,
  loadGameStorage,
  recordDailyCompletion,
  saveGameStorage,
} from './storage';
export type { StorageLike, StreakSummary } from './storage';

export { buildGameShareText } from './shareText';
