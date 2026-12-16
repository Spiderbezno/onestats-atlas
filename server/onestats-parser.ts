import { COUNTRIES, COUNTRY_BY_ISO3 } from '../src/data/countries';
import {
  INDICATORS,
  INDICATOR_BY_ID,
  ONESTATS_API_BASE,
  ONESTATS_ATTRIBUTION,
  TAS_PROJECTION_INDICATOR_ID,
} from '../src/data/indicators';
import { PILLARS } from '../src/data/pillars';
import type {
  CountryIndicatorValue,
  DatasetBundle,
  IndicatorDefinition,
  IndicatorSeries,
  TimeSeriesPoint,
} from '../src/data/types';

export interface OneStatsCountrySeriesRaw {
  country: string;
  name?: string;
  values: Array<number | null>;
}

export interface OneStatsIndicatorDataRaw {
  indicator: string;
  name?: string;
  unit?: string;
  source?: string;
  series: OneStatsCountrySeriesRaw[];
}

export interface OneStatsDataResponseRaw {
  from: number;
  to: number;
  data: OneStatsIndicatorDataRaw[];
}

const PROJECTION_TARGET_YEAR = 2040;

/**
 * Parses a single raw OneStats indicator block into our typed IndicatorSeries.
 * - Preserves null/missing observations honestly (never coerces null to 0).
 * - Scans backwards from `to` to `from` for observed indicators to pick latest non-null.
 * - For `isProjection` indicators (e.g. cckp:hd35.ssp245), extracts the 2040 value
 *   as `latestValue` (`latestYear: 2040`) and also sets `projection2040`.
 */
export function parseOneStatsIndicator(
  raw: OneStatsIndicatorDataRaw,
  fromYear: number,
  fetchedAt: string,
  definition?: IndicatorDefinition
): IndicatorSeries {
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

    if (definition?.isProjection) {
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

  return {
    indicatorId: raw.indicator,
    ...(raw.name?.trim() ? { name: raw.name.trim() } : {}),
    source: definition?.source ?? raw.source ?? raw.indicator.split(':')[0] ?? 'unknown',
    unit: definition?.unit ?? raw.unit ?? '',
    fetchedAt,
    valuesByIso3,
    yearRange: minYear <= maxYear ? [minYear, maxYear] : null,
    countryCount,
  };
}

/**
 * Combines the historical batch and climate projection batch responses from OneStats
 * into a complete DatasetBundle, attaching cckp:tas.ssp245[2040] as `projection2040`
 * on `cckp:tas`.
 */
export function buildDatasetBundle(
  historicalBatch: OneStatsDataResponseRaw,
  projectionBatch: OneStatsDataResponseRaw,
  fetchedAt: string,
  source: DatasetBundle['source']
): DatasetBundle {
  const seriesMap: Record<string, IndicatorSeries> = {};

  for (const item of historicalBatch.data ?? []) {
    const def = INDICATOR_BY_ID[item.indicator];
    seriesMap[item.indicator] = parseOneStatsIndicator(
      item,
      historicalBatch.from,
      fetchedAt,
      def
    );
  }

  let tasProjectionRaw: OneStatsIndicatorDataRaw | undefined;
  for (const item of projectionBatch.data ?? []) {
    if (item.indicator === TAS_PROJECTION_INDICATOR_ID) {
      tasProjectionRaw = item;
      continue;
    }
    const def = INDICATOR_BY_ID[item.indicator];
    seriesMap[item.indicator] = parseOneStatsIndicator(
      item,
      projectionBatch.from,
      fetchedAt,
      def
    );
  }

  // Attach 2040 projected mean temperature from cckp:tas.ssp245 onto cckp:tas
  const tasSeries = seriesMap['cckp:tas'];
  if (tasSeries && tasProjectionRaw) {
    const idx2040 = PROJECTION_TARGET_YEAR - projectionBatch.from;
    for (const row of tasProjectionRaw.series ?? []) {
      const iso3 = row.country?.trim().toUpperCase();
      if (!iso3 || !COUNTRY_BY_ISO3[iso3]) continue;
      const val2040 = row.values?.[idx2040];
      if (typeof val2040 === 'number' && Number.isFinite(val2040)) {
        const existing = tasSeries.valuesByIso3[iso3];
        if (existing) {
          existing.projection2040 = val2040;
        } else {
          tasSeries.valuesByIso3[iso3] = {
            latestValue: null,
            latestYear: null,
            series: [],
            projection2040: val2040,
          };
        }
      }
    }
  }

  return {
    version: '1.0.0',
    source,
    attribution: ONESTATS_ATTRIBUTION,
    apiBaseUrl: ONESTATS_API_BASE,
    fetchedAt,
    pillars: PILLARS,
    indicators: INDICATORS,
    countries: COUNTRIES,
    series: seriesMap,
  };
}
