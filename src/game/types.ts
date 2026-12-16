import type {
  IndicatorDefinition,
  PillarId,
  RegionId,
  TimeSeriesPoint,
} from '../data/types';

export type GameMode = 'higher_lower' | 'curve_mystery';

export type GameSessionKind = 'daily' | 'practice';

export type GameLocale = 'en' | 'es';

export type HigherLowerChoice = 'A' | 'B';

export interface HigherLowerCountry {
  iso3: string;
  iso2: string;
  name: string;
  region: RegionId;
  subregion: string;
  value: number;
  year: number;
}

export interface HigherLowerRound {
  roundIndex: number;
  roundNumber: number;
  indicator: IndicatorDefinition;
  indicatorId: string;
  source: string;
  sourceName: string;
  unit: string;
  countryA: HigherLowerCountry;
  countryB: HigherLowerCountry;
  /** Which country has the strictly higher numeric value. */
  winner: HigherLowerChoice;
  /** Relative difference |A - B| / max(|A|, |B|, 1). */
  relativeDiff: number;
}

export interface HigherLowerEvaluation {
  roundIndex: number;
  guess: HigherLowerChoice;
  winner: HigherLowerChoice;
  isCorrect: boolean;
  indicatorId: string;
  source: string;
  sourceName: string;
  unit: string;
  countryA: HigherLowerCountry;
  countryB: HigherLowerCountry;
  difference: number;
  ratio: number | null;
}

export interface HigherLowerChallenge {
  mode: 'higher_lower';
  kind: GameSessionKind;
  dateKey: string;
  seed: string;
  totalRounds: number;
  rounds: HigherLowerRound[];
}

export interface CurveMysterySeries {
  indicator: IndicatorDefinition;
  indicatorId: string;
  source: string;
  sourceName: string;
  unit: string;
  latestValue: number;
  latestYear: number;
  minYear: number;
  maxYear: number;
  points: TimeSeriesPoint[];
}

export type CurveMysteryClueKind = 'geography' | 'top_pillar' | 'standout_stat';

export interface CurveMysteryClue {
  index: number;
  clueNumber: number;
  kind: CurveMysteryClueKind;
  labelEn: string;
  labelEs: string;
  textEn: string;
  textEs: string;
  region?: RegionId;
  subregion?: string;
  pillarId?: PillarId;
  pillarScore?: number;
  indicatorId?: string;
  statValue?: number;
  statYear?: number;
  statUnit?: string;
  projection2040?: number;
}

export interface CurveMysteryOption {
  iso3: string;
  iso2: string;
  name: string;
  region: RegionId;
  subregion: string;
}

export interface CurveMysteryRound {
  roundIndex: number;
  roundNumber: number;
  answer: CurveMysteryOption;
  answerIso3: string;
  curves: CurveMysterySeries[];
  clues: CurveMysteryClue[];
  options: CurveMysteryOption[];
  compositeScore: number | null;
  globalRank: number | null;
}

export interface CurveMysteryEvaluation {
  roundIndex: number;
  guessIso3: string;
  answerIso3: string;
  answerName: string;
  isCorrect: boolean;
  cluesUsed: number;
  points: number;
  compositeScore: number | null;
  globalRank: number | null;
}

export interface CurveMysteryChallenge {
  mode: 'curve_mystery';
  kind: GameSessionKind;
  dateKey: string;
  seed: string;
  totalRounds: number;
  rounds: CurveMysteryRound[];
}

export interface DailyCompletionRecord {
  dateKey: string;
  mode: GameMode;
  score: number;
  total: number;
  results: boolean[];
  cluesUsedPerRound?: number[];
  completedAt: string;
}

export interface ModeStats {
  mode: GameMode;
  gamesPlayed: number;
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  totalCorrect: number;
  totalRounds: number;
  history: Record<string, DailyCompletionRecord>;
}

export interface GameStorageState {
  version: 1;
  higher_lower: ModeStats;
  curve_mystery: ModeStats;
}

export interface GameShareSummary {
  mode: GameMode;
  kind: GameSessionKind;
  dateKey: string;
  score: number;
  total: number;
  results: boolean[];
  cluesUsedPerRound?: number[];
  streak?: number;
}
