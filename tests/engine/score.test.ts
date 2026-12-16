import { describe, expect, it } from 'vitest';
import type { CountryMetadata, DatasetBundle, IndicatorDefinition } from '../../src/data/types';
import { PILLARS } from '../../src/data/pillars';
import {
  createConfigFromPreset,
  getConfidenceTier,
  scoreDataset,
} from '../../src/engine';

const COUNTRIES: CountryMetadata[] = [
  { iso3: 'AAA', iso2: 'AA', numericCode: '001', name: 'Alpha', region: 'Europe', subregion: 'Western Europe' },
  { iso3: 'BBB', iso2: 'BB', numericCode: '002', name: 'Beta', region: 'Europe', subregion: 'Northern Europe' },
  { iso3: 'CCC', iso2: 'CC', numericCode: '003', name: 'Gamma', region: 'Americas', subregion: 'South America' },
  { iso3: 'DDD', iso2: 'DD', numericCode: '004', name: 'Delta', region: 'Asia-Pacific', subregion: 'East Asia' },
];

const INDICATORS: IndicatorDefinition[] = [
  {
    id: 'macro:gdp',
    title: 'GDP per Capita',
    shortTitle: 'GDP',
    pillar: 'macro',
    source: 'wb',
    sourceName: 'World Bank',
    unit: 'USD',
    format: 'currency',
    decimals: 0,
    direction: 'higher_is_better',
    description: 'GDP',
    defaultWeight: 1,
  },
  {
    id: 'macro:unemp',
    title: 'Unemployment',
    shortTitle: 'Unemp',
    pillar: 'macro',
    source: 'wb',
    sourceName: 'World Bank',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'lower_is_better',
    description: 'Unemployment',
    defaultWeight: 1,
  },
  {
    id: 'qol:life',
    title: 'Life Expectancy',
    shortTitle: 'Life Exp',
    pillar: 'quality_of_life',
    source: 'wb',
    sourceName: 'World Bank',
    unit: 'years',
    format: 'years',
    decimals: 1,
    direction: 'higher_is_better',
    description: 'Life exp',
    defaultWeight: 1,
  },
  {
    id: 'dig:net',
    title: 'Internet Users',
    shortTitle: 'Internet',
    pillar: 'digital',
    source: 'wb',
    sourceName: 'World Bank',
    unit: '%',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description: 'Internet',
    defaultWeight: 1,
  },
  {
    id: 'open:trade',
    title: 'Trade Openness',
    shortTitle: 'Trade',
    pillar: 'openness',
    source: 'wb',
    sourceName: 'World Bank',
    unit: '% GDP',
    format: 'percent',
    decimals: 1,
    direction: 'higher_is_better',
    description: 'Trade',
    defaultWeight: 1,
  },
  {
    id: 'clim:temp',
    title: 'Annual Mean Temp',
    shortTitle: 'Temp',
    pillar: 'climate',
    source: 'cckp',
    sourceName: 'CCKP',
    unit: '°C',
    format: 'temperature',
    decimals: 1,
    direction: 'target_range',
    isClimateTemp: true,
    targetRange: { min: 16, max: 22, ideal: 19, falloffMin: -5, falloffMax: 35 },
    description: 'Temp',
    defaultWeight: 1,
  },
];

function buildDataset(): DatasetBundle {
  return {
    version: '1.0.0',
    source: 'onestats-snapshot',
    attribution: 'OneStats',
    apiBaseUrl: 'https://onestats.org',
    fetchedAt: '2026-01-01T00:00:00Z',
    pillars: PILLARS,
    indicators: INDICATORS,
    countries: COUNTRIES,
    series: {
      'macro:gdp': {
        indicatorId: 'macro:gdp',
        source: 'wb',
        unit: 'USD',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 4,
        valuesByIso3: {
          AAA: { latestValue: 60000, latestYear: 2024, series: [{ year: 2015, value: 50000 }, { year: 2024, value: 60000 }] },
          BBB: { latestValue: 40000, latestYear: 2024, series: [{ year: 2015, value: 35000 }, { year: 2024, value: 40000 }] },
          CCC: { latestValue: 20000, latestYear: 2024, series: [{ year: 2015, value: 22000 }, { year: 2024, value: 20000 }] },
          DDD: { latestValue: 60000, latestYear: 2024, series: [{ year: 2015, value: 45000 }, { year: 2024, value: 60000 }] },
        },
      },
      'macro:unemp': {
        indicatorId: 'macro:unemp',
        source: 'wb',
        unit: '%',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 3,
        valuesByIso3: {
          AAA: { latestValue: 3, latestYear: 2024, series: [] },
          BBB: { latestValue: 6, latestYear: 2024, series: [] },
          CCC: { latestValue: 9, latestYear: 2024, series: [] },
          // DDD is intentionally missing unemployment
          DDD: { latestValue: null, latestYear: null, series: [] },
        },
      },
      'qol:life': {
        indicatorId: 'qol:life',
        source: 'wb',
        unit: 'years',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 3,
        valuesByIso3: {
          AAA: { latestValue: 82, latestYear: 2024, series: [] },
          BBB: { latestValue: 78, latestYear: 2024, series: [] },
          CCC: { latestValue: 72, latestYear: 2024, series: [] },
          // DDD is missing the entire quality_of_life pillar
        },
      },
      'dig:net': {
        indicatorId: 'dig:net',
        source: 'wb',
        unit: '%',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 3,
        valuesByIso3: {
          AAA: { latestValue: 95, latestYear: 2024, series: [] },
          BBB: { latestValue: 85, latestYear: 2024, series: [] },
          CCC: { latestValue: 60, latestYear: 2024, series: [] },
        },
      },
      'open:trade': {
        indicatorId: 'open:trade',
        source: 'wb',
        unit: '% GDP',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 4,
        valuesByIso3: {
          AAA: { latestValue: 80, latestYear: 2024, series: [] },
          BBB: { latestValue: 120, latestYear: 2024, series: [] },
          CCC: { latestValue: 40, latestYear: 2024, series: [] },
          DDD: { latestValue: 120, latestYear: 2024, series: [] },
        },
      },
      'clim:temp': {
        indicatorId: 'clim:temp',
        source: 'cckp',
        unit: '°C',
        fetchedAt: '2026-01-01T00:00:00Z',
        yearRange: [2015, 2024],
        countryCount: 4,
        valuesByIso3: {
          AAA: { latestValue: 19, latestYear: 2024, series: [], projection2040: 20.5 },
          BBB: { latestValue: 8, latestYear: 2024, series: [], projection2040: 9.8 },
          CCC: { latestValue: 26, latestYear: 2024, series: [], projection2040: 28.0 },
          DDD: { latestValue: 20, latestYear: 2024, series: [], projection2040: 21.2 },
        },
      },
    },
  };
}

describe('scoreDataset', () => {
  it('assigns confidence tiers using exact >=80 / >=55 / <55 thresholds', () => {
    expect(getConfidenceTier(100)).toBe('High');
    expect(getConfidenceTier(80)).toBe('High');
    expect(getConfidenceTier(79.9)).toBe('Medium');
    expect(getConfidenceTier(55)).toBe('Medium');
    expect(getConfidenceTier(54.9)).toBe('Low');
    expect(getConfidenceTier(0)).toBe('Low');
  });

  it('never treats missing indicators as 0 and proportionally re-weights available indicators and pillars', () => {
    const dataset = buildDataset();
    const config = createConfigFromPreset('balanced', { minCoverage: 0 });
    const result = scoreDataset(dataset, config);

    const delta = result.byIso3.DDD;
    // DDD has macro:gdp (100), open:trade (100), clim:temp (100), and is missing 3 of 6 indicators (50% coverage)
    expect(delta.indicators['macro:unemp'].normalizedScore).toBeNull();
    expect(delta.indicators['macro:unemp'].effectiveWeight).toBe(0);

    // Within macro, only GDP is available (score 100), so macro pillar must score 100 (NOT 50!)
    expect(delta.pillars.macro.score).toBeCloseTo(100, 5);
    expect(delta.pillars.macro.coverage).toBeCloseTo(50, 5);

    // Missing pillars (quality_of_life, digital) have score null and effectiveWeight 0
    expect(delta.pillars.quality_of_life.score).toBeNull();
    expect(delta.pillars.quality_of_life.effectiveWeight).toBe(0);
    expect(delta.pillars.digital.score).toBeNull();

    // Remaining 3 active pillars (macro, openness, climate) each re-weight to 1/3 and all score 100
    expect(delta.pillars.macro.effectiveWeight).toBeCloseTo(1 / 3, 5);
    expect(delta.pillars.openness.effectiveWeight).toBeCloseTo(1 / 3, 5);
    expect(delta.pillars.climate.effectiveWeight).toBeCloseTo(1 / 3, 5);
    expect(delta.compositeScore).toBeCloseTo(100, 5);

    // Coverage is 3/6 = 50% => Low confidence
    expect(delta.coverage).toBeCloseTo(50, 5);
    expect(delta.confidence).toBe('Low');
  });

  it('enforces minCoverage filter while preserving allCountries and byIso3/byNumericCode lookups', () => {
    const dataset = buildDataset();
    const config = createConfigFromPreset('balanced', { minCoverage: 55 });
    const result = scoreDataset(dataset, config);

    // DDD has 50% coverage so it is excluded from rankedCountries
    expect(result.byIso3.DDD.meetsMinCoverage).toBe(false);
    expect(result.byIso3.DDD.rank).toBeNull();
    expect(result.byIso3.DDD.globalRank).toBeNull();

    expect(result.rankedCountries.map((c) => c.iso3)).toEqual(['AAA', 'BBB', 'CCC']);
    expect(result.allCountries).toHaveLength(4);
    expect(result.byNumericCode['001'].iso3).toBe('AAA');
    expect(result.byNumericCode['004'].iso3).toBe('DDD');
  });

  it('applies regionFilter to rankedCountries while preserving globalRank', () => {
    const dataset = buildDataset();
    const config = createConfigFromPreset('balanced', {
      minCoverage: 55,
      regionFilter: 'Americas',
    });
    const result = scoreDataset(dataset, config);

    expect(result.rankedCountries.map((c) => c.iso3)).toEqual(['CCC']);
    expect(result.byIso3.CCC.rank).toBe(1);
    expect(result.byIso3.CCC.globalRank).toBe(3);
    expect(result.byIso3.AAA.rank).toBeNull();
    expect(result.byIso3.AAA.globalRank).toBe(1);
  });

  it('changes rankings deterministically when pillar weights shift', () => {
    const dataset = buildDataset();

    // Heavy openness favors BBB (trade=120) over AAA (trade=80)
    const opennessHeavy = createConfigFromPreset('balanced', {
      minCoverage: 55,
      pillarWeights: { macro: 0, quality_of_life: 0, digital: 0, openness: 100, climate: 0 },
    });
    const resOpen = scoreDataset(dataset, opennessHeavy);
    expect(resOpen.rankedCountries[0].iso3).toBe('BBB');

    // Heavy quality of life favors AAA (life=82) over BBB (life=78)
    const qolHeavy = createConfigFromPreset('balanced', {
      minCoverage: 55,
      pillarWeights: { macro: 0, quality_of_life: 100, digital: 0, openness: 0, climate: 0 },
    });
    const resQol = scoreDataset(dataset, qolHeavy);
    expect(resQol.rankedCountries[0].iso3).toBe('AAA');

    // Deterministic repeatability
    const resQol2 = scoreDataset(dataset, qolHeavy);
    expect(resQol2).toEqual(resQol);
  });

  it('computes climateDelta2040 and topStrength/topWeakness', () => {
    const dataset = buildDataset();
    const result = scoreDataset(dataset, createConfigFromPreset('balanced'));

    const alpha = result.byIso3.AAA;
    expect(alpha.indicators['clim:temp'].climateDelta2040?.delta).toBeCloseTo(1.5, 5);
    expect(alpha.topStrength).not.toBeNull();
    expect(alpha.topWeakness).not.toBeNull();
  });
});
