export type PillarId =
  | 'macro'
  | 'quality_of_life'
  | 'digital'
  | 'openness'
  | 'climate';

export type ScoringDirection =
  | 'higher_is_better'
  | 'lower_is_better'
  | 'target_range';

export type RegionId =
  | 'Europe'
  | 'Americas'
  | 'Asia-Pacific'
  | 'Africa'
  | 'MENA';

export type ValueFormat =
  | 'currency'
  | 'percent'
  | 'number'
  | 'years'
  | 'temperature'
  | 'days'
  | 'index';

export interface TargetRange {
  /** Lower bound of the ideal target window (scores 100 within [min, max]). */
  min: number;
  /** Upper bound of the ideal target window (scores 100 within [min, max]). */
  max: number;
  /** Center point of the target window. */
  ideal: number;
  /** Optional lower falloff bound where score reaches 0. */
  falloffMin?: number;
  /** Optional upper falloff bound where score reaches 0. */
  falloffMax?: number;
}

export interface PillarDefinition {
  id: PillarId;
  title: string;
  shortTitle: string;
  description: string;
  color: string;
}

export interface IndicatorDefinition {
  /** Exact OneStats API indicator ID (e.g. "wb:NY.GDP.PCAP.PP.CD"). */
  id: string;
  /** Human-readable English title. */
  title: string;
  /** Compact label for table headers and sparkline cards. */
  shortTitle: string;
  /** Pillar this indicator belongs to. */
  pillar: PillarId;
  /** Short source prefix from OneStats (e.g. "wb", "imf", "cckp"). */
  source: string;
  /** Full human-readable source organization name. */
  sourceName: string;
  /** Measurement unit (e.g. "USD (PPP)", "%", "years", "°C"). */
  unit: string;
  /** Formatting hint for UI display. */
  format: ValueFormat;
  /** Number of decimal places to display. */
  decimals: number;
  /** Directionality used by the scoring engine. */
  direction: ScoringDirection;
  /** Target window when direction === "target_range". */
  targetRange?: TargetRange;
  /** True when the indicator represents a future climate projection (e.g. 2040). */
  isProjection?: boolean;
  /** True when the indicator responds to the user's ideal annual temperature slider. */
  isClimateTemp?: boolean;
  /** Concise explanation of what the indicator measures. */
  description: string;
  /** Default relative weight within its pillar (positive number, typically 1). */
  defaultWeight: number;
}

export interface TimeSeriesPoint {
  year: number;
  value: number;
}

export interface CountryIndicatorValue {
  /** Most recent non-null historical/observed value (or primary value for projections). */
  latestValue: number | null;
  /** Year of latestValue. */
  latestYear: number | null;
  /** Chronologically sorted (ascending by year) observations. */
  series: TimeSeriesPoint[];
  /** Optional 2040 projection value when available alongside historical series. */
  projection2040?: number | null;
}

export interface IndicatorSeries {
  indicatorId: string;
  /** Optional human-readable indicator name returned by OneStats. */
  name?: string;
  source: string;
  unit: string;
  /** ISO 8601 timestamp when this indicator was fetched from OneStats. */
  fetchedAt: string;
  /** Map of ISO 3166-1 alpha-3 country code (uppercase) to indicator observations. */
  valuesByIso3: Record<string, CountryIndicatorValue>;
  /** [minYear, maxYear] across all countries in this series, or null if empty. */
  yearRange: [number, number] | null;
  /** Count of countries with a non-null latestValue. */
  countryCount: number;
}

export interface CountryMetadata {
  /** ISO 3166-1 alpha-3 code, uppercase (e.g. "PRT"). */
  iso3: string;
  /** ISO 3166-1 alpha-2 code, uppercase (e.g. "PT"). */
  iso2: string;
  /** Zero-padded 3-digit ISO 3166-1 numeric code (e.g. "620") matching world-atlas TopoJSON IDs. */
  numericCode: string;
  /** Standard English country name. */
  name: string;
  /** Broad geographic region for filtering. */
  region: RegionId;
  /** More granular subregion label. */
  subregion: string;
}

export interface DatasetBundle {
  version: string;
  /** Origin of this dataset payload. */
  source: 'onestats-live' | 'onestats-cache' | 'onestats-snapshot';
  /** Human-readable provenance attribution string. */
  attribution: string;
  /** Base URL of the upstream OneStats API. */
  apiBaseUrl: string;
  /** ISO 8601 timestamp of the dataset fetch/sync. */
  fetchedAt: string;
  pillars: PillarDefinition[];
  indicators: IndicatorDefinition[];
  countries: CountryMetadata[];
  /** Indicator data keyed by IndicatorDefinition.id. */
  series: Record<string, IndicatorSeries>;
}

export interface OneStatsSearchResult {
  /** Exact OneStats API indicator ID (e.g. "wb:IT.NET.BBND.P2"). */
  id: string;
  /** Human-readable indicator name from OneStats. */
  name: string;
  /** Measurement unit string (may be empty if unspecified). */
  unit: string;
  /** Short source prefix (e.g. "wb", "imf", "cckp", "ember"). */
  source: string;
  /** Optional topic/category label from the publisher. */
  topic?: string;
  /** Earliest year available for this indicator, or null if unknown. */
  firstYear: number | null;
  /** Latest year available for this indicator, or null if unknown. */
  lastYear: number | null;
  /** Number of country/entity series available, or null if unknown. */
  seriesCount: number | null;
}

export interface OneStatsSearchResponse {
  query: string;
  matches: number;
  results: OneStatsSearchResult[];
}
