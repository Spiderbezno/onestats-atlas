import type { PillarId } from '../data/types';
import type {
  CountryScore,
  HeadToHeadComparison,
  ScoringConfig,
} from '../engine/types';
import type { Locale } from '../i18n/types';

export interface Top3CardParams {
  /** Top ranked countries (up to 3 are rendered). */
  countries: CountryScore[];
  /** Active scoring configuration (preset, pillar weights, region filter). */
  config: ScoringConfig;
  /** Target locale for all labels and dates. Defaults to 'en'. */
  locale?: Locale;
  /** Optional timestamp for the card footer. Defaults to current date. */
  generatedAt?: string | Date;
  /** Optional count of eligible ranked nations. */
  eligibleCount?: number;
  /** Optional count of active indicators. */
  indicatorCount?: number;
  /** Optional custom title override. */
  title?: string;
}

export interface ComparisonCardParams {
  /** Head-to-head comparison computed by the scoring engine (2–3 countries). */
  comparison: HeadToHeadComparison;
  /** Optional active scoring configuration for preset/region metadata. */
  config?: ScoringConfig;
  /** Target locale for all labels and dates. Defaults to 'en'. */
  locale?: Locale;
  /** Optional timestamp for the card footer. Defaults to current date. */
  generatedAt?: string | Date;
  /** Optional custom title override. */
  title?: string;
}

export interface Top3CardWeightChip {
  pillarId: PillarId;
  shortTitle: string;
  weightPercent: number;
  color: string;
}

export interface Top3CardPillarBar {
  pillarId: PillarId;
  shortTitle: string;
  score: number | null;
  formattedScore: string;
  color: string;
}

export interface Top3CardCountryEntry {
  rank: number;
  iso3: string;
  name: string;
  regionLabel: string;
  compositeScore: number | null;
  formattedScore: string;
  coveragePercent: number;
  coverageLabel: string;
  pillars: Top3CardPillarBar[];
}

export interface Top3CardModel {
  locale: Locale;
  kicker: string;
  title: string;
  profileLabel: string;
  regionLabel: string;
  subtitleLine: string;
  scoreLabel: string;
  weightsLabel: string;
  weightChips: Top3CardWeightChip[];
  countries: Top3CardCountryEntry[];
  emptyMessage: string;
  attribution: string;
  generatedLabel: string;
}

export interface ComparisonCardAdvantage {
  indicatorId: string;
  label: string;
  leadLabel: string;
  scoreLead: number;
}

export interface ComparisonCardCountryEntry {
  iso3: string;
  name: string;
  regionLabel: string;
  rankLabel: string;
  compositeScore: number | null;
  formattedScore: string;
  coverageLabel: string;
  isLeader: boolean;
  color: string;
  advantages: ComparisonCardAdvantage[];
}

export interface ComparisonCardPillarRow {
  pillarId: PillarId;
  shortTitle: string;
  scores: Array<{
    iso3: string;
    score: number | null;
    formattedScore: string;
    color: string;
  }>;
  leaderIso3: string | null;
}

export interface ComparisonCardModel {
  locale: Locale;
  kicker: string;
  title: string;
  countriesHeadline: string;
  profileMeta: string | null;
  leaderBadgeLabel: string | null;
  compositeLabel: string;
  pillarsSectionLabel: string;
  advantagesSectionLabel: string;
  noAdvantagesLabel: string;
  countries: ComparisonCardCountryEntry[];
  pillarRows: ComparisonCardPillarRow[];
  attribution: string;
  generatedLabel: string;
}
