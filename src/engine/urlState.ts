import type { RegionId } from '../data/types';
import { clamp } from './normalize';
import {
  createConfigFromPreset,
  detectPresetId,
  isPresetId,
  PILLAR_ORDER,
} from './presets';
import type { IndicatorWeights, PillarWeights, ScoringConfig } from './types';

const VALID_REGIONS: ReadonlySet<string> = new Set<RegionId | 'Global'>([
  'Global',
  'Europe',
  'Americas',
  'Asia-Pacific',
  'Africa',
  'MENA',
]);

const MAX_PINNED_COUNTRIES = 3;

function parseFiniteNumber(raw: string | null): number | null {
  if (raw === null || raw.trim() === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function normalizePinnedCountries(codes: readonly string[]): string[] {
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of codes) {
    const code = raw.trim().toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      normalized.push(code);
      if (normalized.length >= MAX_PINNED_COUNTRIES) break;
    }
  }

  return normalized;
}

/**
 * Serializes a ScoringConfig into a compact, deterministic URL query string
 * (without a leading `?`).
 */
export function serializeConfigToQuery(config: ScoringConfig): string {
  const params = new URLSearchParams();
  const effectivePreset =
    config.presetId !== 'custom' && detectPresetId(config.pillarWeights) === config.presetId
      ? config.presetId
      : detectPresetId(config.pillarWeights);

  params.set('preset', effectivePreset);

  const weightsStr = PILLAR_ORDER.map((pillar) => {
    const w = clamp(Math.round((config.pillarWeights[pillar] ?? 0) * 10) / 10, 0, 100);
    return String(w);
  }).join(',');
  params.set('w', weightsStr);

  const minCoverage = Math.round(clamp(config.minCoverage, 0, 100));
  params.set('cov', String(minCoverage));

  if (config.regionFilter && config.regionFilter !== 'Global') {
    params.set('region', config.regionFilter);
  }

  const idealTemp = Math.round(clamp(config.idealTemp, -10, 40) * 10) / 10;
  params.set('temp', String(idealTemp));

  const pinned = normalizePinnedCountries(config.pinnedCountries);
  if (pinned.length > 0) {
    params.set('pin', pinned.join(','));
  }

  if (config.indicatorWeights && Object.keys(config.indicatorWeights).length > 0) {
    const pairs = Object.entries(config.indicatorWeights)
      .filter(([, weight]) => Number.isFinite(weight) && weight >= 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, weight]) => `${id}=${Math.round(clamp(weight, 0, 100) * 100) / 100}`);
    if (pairs.length > 0) {
      params.set('iw', pairs.join(','));
    }
  }

  return params.toString();
}

/**
 * Deserializes a URL query string (with or without leading `?`) into a valid,
 * clamped ScoringConfig, falling back gracefully on missing or malformed parameters.
 */
export function deserializeConfigFromQuery(
  queryString: string,
  fallback?: Partial<ScoringConfig>
): ScoringConfig {
  const base = createConfigFromPreset('balanced', fallback);
  const cleaned = queryString.startsWith('?') ? queryString.slice(1) : queryString;
  const params = new URLSearchParams(cleaned);

  // 1. Preset first (sets baseline weights, idealTemp, minCoverage when explicit).
  const rawPreset = params.get('preset');
  let config: ScoringConfig = {
    ...base,
    pillarWeights: { ...base.pillarWeights },
    pinnedCountries: [...base.pinnedCountries],
  };

  if (rawPreset && isPresetId(rawPreset)) {
    config = createConfigFromPreset(rawPreset, {
      regionFilter: config.regionFilter,
      pinnedCountries: config.pinnedCountries,
    });
  } else if (rawPreset === 'custom') {
    config.presetId = 'custom';
  }

  // 2. Explicit pillar weights override preset weights if valid.
  const rawWeights = params.get('w');
  if (rawWeights) {
    const parts = rawWeights.split(',');
    if (parts.length === PILLAR_ORDER.length) {
      const parsed = parts.map((p) => parseFiniteNumber(p));
      if (parsed.every((v): v is number => v !== null)) {
        const nextWeights = {} as PillarWeights;
        PILLAR_ORDER.forEach((pillar, idx) => {
          nextWeights[pillar] = clamp(parsed[idx], 0, 100);
        });
        config.pillarWeights = nextWeights;
        config.presetId = detectPresetId(nextWeights);
      }
    }
  }

  // 3. Minimum coverage threshold
  const cov = parseFiniteNumber(params.get('cov'));
  if (cov !== null) {
    config.minCoverage = Math.round(clamp(cov, 0, 100));
  }

  // 4. Region filter
  const rawRegion = params.get('region');
  if (rawRegion && VALID_REGIONS.has(rawRegion)) {
    config.regionFilter = rawRegion as RegionId | 'Global';
  }

  // 5. Ideal annual mean temperature
  const temp = parseFiniteNumber(params.get('temp'));
  if (temp !== null) {
    config.idealTemp = Math.round(clamp(temp, -10, 40) * 10) / 10;
  }

  // 6. Pinned countries (up to 3 valid ISO3 codes)
  const rawPin = params.get('pin');
  if (rawPin !== null) {
    config.pinnedCountries = normalizePinnedCountries(rawPin.split(','));
  }

  // 7. Optional per-indicator weight overrides
  const rawIndicatorWeights = params.get('iw');
  if (rawIndicatorWeights) {
    const overrides: IndicatorWeights = {};
    for (const entry of rawIndicatorWeights.split(',')) {
      const eqIdx = entry.indexOf('=');
      if (eqIdx <= 0) continue;
      const id = entry.slice(0, eqIdx).trim();
      const val = parseFiniteNumber(entry.slice(eqIdx + 1));
      if (id && val !== null) {
        overrides[id] = clamp(val, 0, 100);
      }
    }
    if (Object.keys(overrides).length > 0) {
      config.indicatorWeights = overrides;
    }
  }

  return config;
}
