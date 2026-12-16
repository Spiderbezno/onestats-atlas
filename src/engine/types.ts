import type {
  IndicatorDefinition,
  PillarId,
  RegionId,
  ScoringDirection,
  TimeSeriesPoint,
  ValueFormat,
} from '../data/types';

export type ConfidenceTier = 'High' | 'Medium' | 'Low';

export type PresetId =
  | 'balanced'
  | 'digital_nomad'
  | 'family_stability'
  | 'long_term_investor'
  | 'climate_2040';

export type PillarWeights = Record<PillarId, number>;

export type IndicatorWeights = Record<string, number>;

export interface PresetProfile {
  id: PresetId;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  pillarWeights: PillarWeights;
  idealTemp: number;
  minCoverage: number;
}

export interface ScoringConfig {
  presetId: PresetId | 'custom';
  pillarWeights: PillarWeights;
  indicatorWeights?: IndicatorWeights;
  /** Minimum indicator coverage % (0-100) required for a country to be ranked. */
  minCoverage: number;
  /** Geographic region filter ('Global' includes all regions). */
  regionFilter: RegionId | 'Global';
  /** Ideal annual mean temperature (°C) for indicators flagged with isClimateTemp. */
  idealTemp: number;
  /** Half-width (°C) around idealTemp scoring 100 (default 2 => [idealTemp-2, idealTemp+2]). */
  idealTempHalfWidth?: number;
  /** Up to 3 pinned ISO3 country codes for head-to-head comparison. */
  pinnedCountries: string[];
}

export interface IndicatorDistribution {
  indicatorId: string;
  count: number;
  min: number;
  max: number;
  p05: number;
  p25: number;
  median: number;
  p75: number;
  p95: number;
  iqr: number;
  /** Winsorized / IQR-clipped lower bound used for normalization. */
  lowerBound: number;
  /** Winsorized / IQR-clipped upper bound used for normalization. */
  upperBound: number;
}

export type TrendDirectionStatus = 'improving' | 'worsening' | 'stable';

export interface TrendAnalysis {
  /** Absolute change from startYear to endYear. */
  delta: number;
  /** Percentage change ((end - start) / |start|) * 100, or null if start === 0. */
  percentChange: number | null;
  /** Ordinary least squares linear regression slope (units per year). */
  slopePerYear: number;
  startYear: number;
  endYear: number;
  startValue: number;
  endValue: number;
  pointCount: number;
  /** Semantic direction relative to indicator scoring direction. */
  directionStatus: TrendDirectionStatus;
}

export interface ClimateProjectionDelta {
  baselineValue: number;
  baselineYear: number;
  projection2040: number;
  /** projection2040 - baselineValue. */
  delta: number;
  /** Percentage change relative to |baselineValue|, or null if baselineValue === 0. */
  percentChange: number | null;
}

export interface CountryIndicatorScore {
  indicatorId: string;
  pillar: PillarId;
  rawValue: number | null;
  latestYear: number | null;
  /** Normalized 0-100 score, or null if rawValue is missing (never coerced to 0). */
  normalizedScore: number | null;
  /** Direction-aligned percentile rank (0-100) among countries with data, or null if missing. */
  percentile: number | null;
  /** Configured weight used within the pillar (0 when missing or disabled). */
  effectiveWeight: number;
  /** 5-to-10 year historical trend analysis, or null if insufficient points. */
  trend: TrendAnalysis | null;
  /** 2040 climate projection delta when projection2040 and baseline exist. */
  climateDelta2040: ClimateProjectionDelta | null;
  series: TimeSeriesPoint[];
  projection2040: number | null;
}

export interface PillarScore {
  pillarId: PillarId;
  /** Weighted average of available indicators (0-100), or null if no data in this pillar. */
  score: number | null;
  /** Percentage of indicators in this pillar with non-null data (0-100). */
  coverage: number;
  availableIndicators: number;
  totalIndicators: number;
  /** Weighted contribution to the country's composite score (0 when missing). */
  contribution: number;
  /** Proportionally re-weighted pillar weight (0-1) among available active pillars. */
  effectiveWeight: number;
}

export interface CountryScore {
  iso3: string;
  iso2: string;
  numericCode: string;
  name: string;
  region: RegionId;
  subregion: string;
  /** 1-based rank among countries passing regionFilter + minCoverage, or null if excluded. */
  rank: number | null;
  /** 1-based global rank among all countries passing minCoverage, or null if excluded. */
  globalRank: number | null;
  /** Weighted composite score (0-100), or null if no active pillar has data. */
  compositeScore: number | null;
  /** Overall indicator coverage percentage across dataset indicators (0-100). */
  coverage: number;
  availableIndicators: number;
  totalIndicators: number;
  confidence: ConfidenceTier;
  /** True when compositeScore !== null and coverage >= config.minCoverage. */
  meetsMinCoverage: boolean;
  pillars: Record<PillarId, PillarScore>;
  indicators: Record<string, CountryIndicatorScore>;
  topStrength: { pillarId: PillarId; score: number } | null;
  topWeakness: { pillarId: PillarId; score: number } | null;
}

export interface ScoringSummary {
  totalCountries: number;
  eligibleCountries: number;
  filteredCountries: number;
  medianCompositeScore: number | null;
  averageCoverage: number;
}

export interface ScoringResult {
  /** All countries scored, sorted by eligibility then compositeScore descending. */
  allCountries: CountryScore[];
  /** Countries passing both regionFilter and minCoverage, sorted by rank ascending. */
  rankedCountries: CountryScore[];
  /** Lookup by uppercase ISO3 code. */
  byIso3: Record<string, CountryScore>;
  /** Lookup by zero-padded 3-digit ISO numeric code (matching world-atlas TopoJSON). */
  byNumericCode: Record<string, CountryScore>;
  /** Cross-country distribution statistics keyed by IndicatorDefinition.id. */
  distributions: Record<string, IndicatorDistribution>;
  summary: ScoringSummary;
}

export interface PillarComparisonRow {
  pillarId: PillarId;
  title: string;
  shortTitle: string;
  scoresByIso3: Record<string, number | null>;
  leaderIso3: string | null;
  spread: number | null;
}

export interface IndicatorComparisonCell {
  rawValue: number | null;
  latestYear: number | null;
  normalizedScore: number | null;
  trend: TrendAnalysis | null;
  climateDelta2040: ClimateProjectionDelta | null;
}

export interface IndicatorComparisonRow {
  indicatorId: string;
  pillar: PillarId;
  title: string;
  shortTitle: string;
  unit: string;
  format: ValueFormat;
  decimals: number;
  source: string;
  direction: ScoringDirection;
  valuesByIso3: Record<string, IndicatorComparisonCell>;
  leaderIso3: string | null;
  scoreSpread: number | null;
}

export interface CountryAdvantage {
  indicatorId: string;
  title: string;
  scoreLead: number;
}

export interface HeadToHeadComparison {
  countries: CountryScore[];
  overallLeaderIso3: string | null;
  pillarRows: PillarComparisonRow[];
  indicatorRows: IndicatorComparisonRow[];
  advantagesByIso3: Record<string, CountryAdvantage[]>;
}

export type IndicatorLookup = Record<string, IndicatorDefinition>;
