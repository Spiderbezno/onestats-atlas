import { COUNTRY_BY_ISO3 } from './countries';
import { ONESTATS_API_BASE } from './indicators';
import type {
  CountryIndicatorValue,
  DatasetBundle,
  IndicatorDefinition,
  IndicatorSeries,
  OneStatsSearchResponse,
  OneStatsSearchResult,
  PillarId,
  ScoringDirection,
  TargetRange,
  TimeSeriesPoint,
  ValueFormat,
} from './types';

export interface RawOneStatsCountrySeries {
  country: string;
  name?: string;
  values: Array<number | null>;
}

export interface RawOneStatsIndicatorData {
  indicator: string;
  name?: string;
  unit?: string;
  source?: string;
  series: RawOneStatsCountrySeries[];
}

export interface RawOneStatsDataResponse {
  from: number;
  to: number;
  data: RawOneStatsIndicatorData[];
}

export interface CustomIndicatorConfig {
  pillar: PillarId;
  direction: ScoringDirection;
  title?: string;
  shortTitle?: string;
  unit?: string;
  source?: string;
  sourceName?: string;
  format?: ValueFormat;
  decimals?: number;
  description?: string;
  defaultWeight?: number;
  targetRange?: TargetRange;
  isProjection?: boolean;
  isClimateTemp?: boolean;
}

export interface FetchCustomIndicatorOptions {
  /** Force a live refetch from the upstream OneStats API via the proxy. */
  refresh?: boolean;
  /** Optional custom API base path (defaults to "/api/onestats"). */
  basePath?: string;
  /** Optional AbortSignal for cancellation. */
  signal?: AbortSignal;
  /** Optional custom fetch implementation (useful for tests). */
  fetchImpl?: typeof fetch;
  /** Start year for direct OneStats fallback (defaults to 2010). */
  from?: number;
  /** End year for direct OneStats fallback (defaults to 2025, or 2045 for projections). */
  to?: number;
}

export interface CustomIndicatorItem {
  definition: IndicatorDefinition;
  series: IndicatorSeries;
}

const DEFAULT_API_BASE = '/api/onestats';
const PROJECTION_TARGET_YEAR = 2040;
const PROJECTION_ID_PATTERN = /\.ssp\d+/i;

const SOURCE_NAME_MAP: Record<string, string> = {
  wb: 'World Bank WDI',
  imf: 'IMF WEO',
  cckp: 'World Bank CCKP',
  ember: 'Ember',
  eurostat: 'Eurostat',
  fao: 'FAO',
  comtrade: 'UN Comtrade',
  openalex: 'OpenAlex',
  unhcr: 'UNHCR',
};

function toFiniteNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function resolveSourceName(source: string): string {
  const key = source.trim().toLowerCase();
  return SOURCE_NAME_MAP[key] ?? (key ? key.toUpperCase() : 'OneStats');
}

function formatIndicatorIdAsTitle(indicatorId: string): string {
  const withoutPrefix = indicatorId.includes(':')
    ? indicatorId.slice(indicatorId.indexOf(':') + 1)
    : indicatorId;
  return withoutPrefix.replace(/[._-]+/g, ' ').trim() || indicatorId;
}

function deriveShortTitle(title: string): string {
  const cleaned = title.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const base = cleaned || title.trim();
  if (base.length <= 24) {
    return base;
  }
  return `${base.slice(0, 21).trimEnd()}...`;
}

function inferValueFormat(unit: string): ValueFormat {
  const lower = unit.toLowerCase();
  if (lower.includes('%') || lower.includes('percent')) {
    return 'percent';
  }
  if (
    lower.includes('$') ||
    lower.includes('usd') ||
    lower.includes('eur') ||
    lower.includes('dollar') ||
    lower.includes('currency')
  ) {
    return 'currency';
  }
  if (lower.includes('°c') || lower.includes('celsius') || lower.includes('kelvin')) {
    return 'temperature';
  }
  if (/\byears?\b/.test(lower)) {
    return 'years';
  }
  if (/\bdays?\b/.test(lower)) {
    return 'days';
  }
  if (lower.includes('index')) {
    return 'index';
  }
  return 'number';
}

function inferDecimals(format: ValueFormat): number {
  switch (format) {
    case 'currency':
      return 0;
    case 'percent':
    case 'years':
    case 'temperature':
    case 'days':
      return 1;
    case 'index':
    case 'number':
    default:
      return 2;
  }
}

function quantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  const weight = pos - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

function deriveDefaultTargetRange(series?: IndicatorSeries): TargetRange | undefined {
  if (!series) return undefined;
  const values: number[] = [];
  for (const obs of Object.values(series.valuesByIso3)) {
    if (obs.latestValue !== null && Number.isFinite(obs.latestValue)) {
      values.push(obs.latestValue);
    }
  }
  if (values.length === 0) return undefined;

  values.sort((a, b) => a - b);
  const min = quantile(values, 0.25);
  const ideal = quantile(values, 0.5);
  const max = quantile(values, 0.75);
  const falloffMin = values[0];
  const falloffMax = values[values.length - 1];

  return {
    min,
    max,
    ideal,
    ...(falloffMin < min ? { falloffMin } : {}),
    ...(falloffMax > max ? { falloffMax } : {}),
  };
}

/**
 * Normalizes a raw OneStats `/v1/search` or proxy `/api/onestats/search` payload
 * into a typed OneStatsSearchResponse.
 */
export function parseOneStatsSearchResponse(
  raw: unknown,
  fallbackQuery = ''
): OneStatsSearchResponse {
  if (!raw || typeof raw !== 'object') {
    return { query: fallbackQuery, matches: 0, results: [] };
  }

  const record = raw as Record<string, unknown>;
  const query =
    typeof record.query === 'string' ? record.query : fallbackQuery;
  const rawResults = Array.isArray(record.results) ? record.results : [];

  const results: OneStatsSearchResult[] = [];
  const seenIds = new Set<string>();

  for (const entry of rawResults) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const name =
      typeof item.name === 'string' && item.name.trim()
        ? item.name.trim()
        : formatIndicatorIdAsTitle(id);
    const unit = typeof item.unit === 'string' ? item.unit.trim() : '';
    const source =
      typeof item.source === 'string' && item.source.trim()
        ? item.source.trim().toLowerCase()
        : (id.includes(':') ? id.split(':')[0].toLowerCase() : 'onestats');
    const topic =
      typeof item.topic === 'string' && item.topic.trim()
        ? item.topic.trim()
        : undefined;

    const firstYear = toFiniteNumberOrNull(item.firstYear ?? item.first_year);
    const lastYear = toFiniteNumberOrNull(item.lastYear ?? item.last_year);
    const seriesCount = toFiniteNumberOrNull(item.seriesCount ?? item.series);

    results.push({
      id,
      name,
      unit,
      source,
      ...(topic ? { topic } : {}),
      firstYear,
      lastYear,
      seriesCount,
    });
  }

  const matches =
    typeof record.matches === 'number' && Number.isFinite(record.matches)
      ? record.matches
      : results.length;

  return {
    query,
    matches,
    results,
  };
}

/**
 * Extracts normalized OneStatsSearchResult[] from either a OneStatsSearchResponse
 * object or a raw array of result entries.
 */
export function parseOneStatsSearchResults(raw: unknown): OneStatsSearchResult[] {
  if (Array.isArray(raw)) {
    return parseOneStatsSearchResponse({ results: raw }).results;
  }
  return parseOneStatsSearchResponse(raw).results;
}

/**
 * Parses a raw OneStats `/v1/data` indicator block into a typed IndicatorSeries.
 * - Filters out non-country aggregates using COUNTRY_BY_ISO3.
 * - Preserves null/missing observations honestly (never coerces null to 0).
 * - Preserves genuine numeric 0 values.
 * - Picks the latest non-null observation (or year 2040 when isProjection is true).
 */
export function parseRawIndicatorSeries(
  raw: RawOneStatsIndicatorData,
  fromYear: number,
  fetchedAt: string,
  options: { isProjection?: boolean; unitOverride?: string } = {}
): IndicatorSeries {
  const { isProjection = false, unitOverride } = options;
  const valuesByIso3: Record<string, CountryIndicatorValue> = {};
  let minYear = Infinity;
  let maxYear = -Infinity;
  let countryCount = 0;

  for (const countryRow of raw.series ?? []) {
    const iso3 = countryRow.country?.trim().toUpperCase();
    if (!iso3 || !COUNTRY_BY_ISO3[iso3]) {
      continue;
    }

    const points: TimeSeriesPoint[] = [];
    const values = countryRow.values ?? [];

    for (let i = 0; i < values.length; i++) {
      const val = values[i];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const year = fromYear + i;
        points.push({ year, value: val });
        if (year < minYear) minYear = year;
        if (year > maxYear) maxYear = year;
      }
    }

    let latestValue: number | null = null;
    let latestYear: number | null = null;
    let projection2040: number | null | undefined = undefined;

    if (isProjection) {
      const point2040 = points.find((p) => p.year === PROJECTION_TARGET_YEAR);
      if (point2040) {
        latestValue = point2040.value;
        latestYear = point2040.year;
        projection2040 = point2040.value;
      } else if (points.length > 0) {
        const last = points[points.length - 1];
        latestValue = last.value;
        latestYear = last.year;
        projection2040 = last.value;
      } else {
        projection2040 = null;
      }
    } else if (points.length > 0) {
      const last = points[points.length - 1];
      latestValue = last.value;
      latestYear = last.year;
    }

    if (latestValue !== null) {
      countryCount += 1;
    }

    valuesByIso3[iso3] = {
      latestValue,
      latestYear,
      series: points,
      ...(projection2040 !== undefined ? { projection2040 } : {}),
    };
  }

  const indicatorId = raw.indicator.trim();
  const source =
    raw.source?.trim().toLowerCase() ||
    (indicatorId.includes(':') ? indicatorId.split(':')[0].toLowerCase() : 'onestats');

  return {
    indicatorId,
    ...(raw.name?.trim() ? { name: raw.name.trim() } : {}),
    source,
    unit: unitOverride ?? raw.unit?.trim() ?? '',
    fetchedAt,
    valuesByIso3,
    yearRange: minYear <= maxYear ? [minYear, maxYear] : null,
    countryCount,
  };
}

/**
 * Builds a complete IndicatorDefinition for a user-added OneStats indicator.
 */
export function buildCustomIndicatorDefinition(
  indicatorId: string,
  config: CustomIndicatorConfig,
  series?: IndicatorSeries
): IndicatorDefinition {
  const id = indicatorId.trim();
  const isProjection = config.isProjection ?? PROJECTION_ID_PATTERN.test(id);
  const title =
    config.title?.trim() ||
    series?.name?.trim() ||
    formatIndicatorIdAsTitle(id);
  const shortTitle = config.shortTitle?.trim() || deriveShortTitle(title);
  const source =
    config.source?.trim().toLowerCase() ||
    series?.source?.trim().toLowerCase() ||
    (id.includes(':') ? id.split(':')[0].toLowerCase() : 'onestats');
  const sourceName = config.sourceName?.trim() || resolveSourceName(source);
  const unit = config.unit !== undefined ? config.unit.trim() : (series?.unit ?? '');
  const format = config.format ?? inferValueFormat(unit);
  const decimals = config.decimals ?? inferDecimals(format);
  const targetRange =
    config.direction === 'target_range'
      ? (config.targetRange ?? deriveDefaultTargetRange(series))
      : undefined;

  return {
    id,
    title,
    shortTitle,
    pillar: config.pillar,
    source,
    sourceName,
    unit,
    format,
    decimals,
    direction: config.direction,
    ...(targetRange ? { targetRange } : {}),
    ...(isProjection ? { isProjection: true } : {}),
    ...(config.isClimateTemp ? { isClimateTemp: true } : {}),
    description:
      config.description?.trim() ||
      `Custom OneStats indicator (${id}) from ${sourceName}.`,
    defaultWeight:
      config.defaultWeight !== undefined &&
      Number.isFinite(config.defaultWeight) &&
      config.defaultWeight > 0
        ? config.defaultWeight
        : 1.0,
  };
}

function isIndicatorSeriesPayload(value: unknown): value is IndicatorSeries {
  if (!value || typeof value !== 'object') return false;
  const rec = value as Record<string, unknown>;
  return (
    typeof rec.indicatorId === 'string' &&
    typeof rec.valuesByIso3 === 'object' &&
    rec.valuesByIso3 !== null
  );
}

/**
 * Fetches a live custom indicator from `/api/onestats/indicator/:id` with automatic
 * CORS fallback to direct `https://onestats.org/v1/data`, returning a ready-to-score
 * `{ definition, series }` pair.
 */
export async function fetchCustomIndicator(
  indicatorId: string,
  config: CustomIndicatorConfig,
  options: FetchCustomIndicatorOptions = {}
): Promise<CustomIndicatorItem> {
  const id = indicatorId.trim();
  if (!id) {
    throw new Error('Indicator ID must be a non-empty string');
  }

  const {
    refresh = false,
    basePath = DEFAULT_API_BASE,
    signal,
    fetchImpl = fetch,
  } = options;
  const isProjection = config.isProjection ?? PROJECTION_ID_PATTERN.test(id);
  const from = options.from ?? 2010;
  const to = options.to ?? (isProjection ? 2045 : 2025);

  let series: IndicatorSeries | null = null;

  // Attempt 1: local caching proxy (/api/onestats/indicator/:id)
  const proxyParams = new URLSearchParams();
  if (refresh) {
    proxyParams.set('refresh', '1');
  }
  const proxyQs = proxyParams.toString();
  const proxyUrl = `${basePath}/indicator/${encodeURIComponent(id)}${proxyQs ? `?${proxyQs}` : ''}`;

  try {
    const proxyResponse = await fetchImpl(proxyUrl, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (proxyResponse.ok) {
      const payload = (await proxyResponse.json()) as unknown;
      if (isIndicatorSeriesPayload(payload)) {
        series = {
          ...payload,
          unit: config.unit !== undefined ? config.unit.trim() : payload.unit,
        };
      }
    }
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    // Fall through to direct OneStats API (CORS *)
  }

  // Attempt 2: direct OneStats API fallback
  if (!series) {
    const directParams = new URLSearchParams({
      indicator: id,
      countries: 'all',
      from: String(from),
      to: String(to),
    });
    const directUrl = `${ONESTATS_API_BASE}/v1/data?${directParams.toString()}`;

    const directResponse = await fetchImpl(directUrl, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (!directResponse.ok) {
      throw new Error(
        `Failed to fetch custom indicator ${id} from OneStats (HTTP ${directResponse.status})`
      );
    }

    const raw = (await directResponse.json()) as RawOneStatsDataResponse;
    const item = raw.data?.[0];
    if (!item) {
      throw new Error(`Indicator not found in OneStats response: ${id}`);
    }

    series = parseRawIndicatorSeries(
      item,
      typeof raw.from === 'number' ? raw.from : from,
      new Date().toISOString(),
      {
        isProjection,
        unitOverride: config.unit !== undefined ? config.unit.trim() : undefined,
      }
    );
  }

  const definition = buildCustomIndicatorDefinition(id, config, series);
  return { definition, series };
}

/**
 * Pure helper that returns a new DatasetBundle merging custom indicator definitions
 * and series (deduplicated by indicator ID) so `scoreDataset()` scores them seamlessly.
 */
export function mergeCustomIndicators(
  bundle: DatasetBundle,
  customItems: ReadonlyArray<CustomIndicatorItem>
): DatasetBundle {
  if (customItems.length === 0) {
    return {
      ...bundle,
      indicators: [...bundle.indicators],
      series: { ...bundle.series },
    };
  }

  // Deduplicate custom items by definition.id (later entry wins)
  const dedupedCustom = new Map<string, CustomIndicatorItem>();
  for (const item of customItems) {
    const id = item.definition.id.trim();
    if (!id) continue;
    dedupedCustom.set(id, item);
  }

  const mergedIndicators: IndicatorDefinition[] = [];
  const mergedSeries: Record<string, IndicatorSeries> = { ...bundle.series };
  const replacedIds = new Set<string>();

  for (const existing of bundle.indicators) {
    const override = dedupedCustom.get(existing.id);
    if (override) {
      mergedIndicators.push(override.definition);
      mergedSeries[existing.id] = override.series;
      replacedIds.add(existing.id);
    } else {
      mergedIndicators.push(existing);
    }
  }

  for (const [id, item] of dedupedCustom.entries()) {
    if (!replacedIds.has(id)) {
      mergedIndicators.push(item.definition);
      mergedSeries[id] = item.series;
    }
  }

  return {
    ...bundle,
    indicators: mergedIndicators,
    series: mergedSeries,
  };
}
