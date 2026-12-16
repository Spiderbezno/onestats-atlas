import { describe, expect, it } from 'vitest';
import type { DatasetBundle } from '../../src/data/types';
import { PILLARS } from '../../src/data/pillars';
import {
  compareCountries,
  createConfigFromPreset,
  deserializeConfigFromQuery,
  detectPresetId,
  PILLAR_ORDER,
  PRESET_PROFILES,
  scoreDataset,
  serializeConfigToQuery,
} from '../../src/engine';

describe('curated presets', () => {
  it('provides all 5 curated presets with weights summing to 100', () => {
    const ids = PRESET_PROFILES.map((p) => p.id);
    expect(ids).toEqual([
      'balanced',
      'digital_nomad',
      'family_stability',
      'long_term_investor',
      'climate_2040',
    ]);

    for (const preset of PRESET_PROFILES) {
      const sum = PILLAR_ORDER.reduce((acc, p) => acc + preset.pillarWeights[p], 0);
      expect(sum).toBe(100);
      expect(detectPresetId(preset.pillarWeights)).toBe(preset.id);
    }

    expect(
      detectPresetId({ macro: 50, quality_of_life: 10, digital: 10, openness: 20, climate: 10 })
    ).toBe('custom');
  });
});

describe('URL query-param serializer / deserializer', () => {
  it('round-trips a full custom configuration cleanly', () => {
    const original = {
      presetId: 'custom' as const,
      pillarWeights: {
        macro: 30,
        quality_of_life: 25,
        digital: 20,
        openness: 15,
        climate: 10,
      },
      minCoverage: 65,
      regionFilter: 'Europe' as const,
      idealTemp: 21.5,
      pinnedCountries: ['PRT', 'JPN', 'CAN'],
      indicatorWeights: {
        'wb:NY.GDP.PCAP.PP.CD': 2,
      },
    };

    const query = serializeConfigToQuery(original);
    const parsed = deserializeConfigFromQuery(`?${query}`);

    expect(parsed).toEqual(original);
  });

  it('round-trips every preset profile', () => {
    for (const preset of PRESET_PROFILES) {
      const cfg = createConfigFromPreset(preset.id);
      const query = serializeConfigToQuery(cfg);
      const parsed = deserializeConfigFromQuery(query);
      expect(parsed).toEqual(cfg);
    }
  });

  it('sanitizes malformed, out-of-range, and duplicate query inputs safely', () => {
    const parsed = deserializeConfigFromQuery(
      '?preset=invalid&w=150,-10,20,30,40&cov=999&region=Mars&temp=99&pin=prt,PRT,usa,can,deu,12'
    );

    expect(parsed.presetId).toBe('custom');
    expect(parsed.pillarWeights).toEqual({
      macro: 100,
      quality_of_life: 0,
      digital: 20,
      openness: 30,
      climate: 40,
    });
    expect(parsed.minCoverage).toBe(100);
    expect(parsed.regionFilter).toBe('Global');
    expect(parsed.idealTemp).toBe(40);
    // Deduplicated, uppercased, invalid codes dropped, capped at 3
    expect(parsed.pinnedCountries).toEqual(['PRT', 'USA', 'CAN']);
  });
});

describe('head-to-head comparison helper', () => {
  it('compares pinned countries and identifies leaders, spreads, and advantages', () => {
    const dataset: DatasetBundle = {
      version: '1.0.0',
      source: 'onestats-snapshot',
      attribution: 'OneStats',
      apiBaseUrl: 'https://onestats.org',
      fetchedAt: '2026-01-01T00:00:00Z',
      pillars: PILLARS,
      indicators: [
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
      ],
      countries: [
        { iso3: 'PRT', iso2: 'PT', numericCode: '620', name: 'Portugal', region: 'Europe', subregion: 'Southern Europe' },
        { iso3: 'NOR', iso2: 'NO', numericCode: '578', name: 'Norway', region: 'Europe', subregion: 'Northern Europe' },
      ],
      series: {
        'macro:gdp': {
          indicatorId: 'macro:gdp',
          source: 'wb',
          unit: 'USD',
          fetchedAt: '2026-01-01T00:00:00Z',
          yearRange: [2020, 2024],
          countryCount: 2,
          valuesByIso3: {
            PRT: { latestValue: 45000, latestYear: 2024, series: [] },
            NOR: { latestValue: 95000, latestYear: 2024, series: [] },
          },
        },
        'clim:temp': {
          indicatorId: 'clim:temp',
          source: 'cckp',
          unit: '°C',
          fetchedAt: '2026-01-01T00:00:00Z',
          yearRange: [2020, 2024],
          countryCount: 2,
          valuesByIso3: {
            PRT: { latestValue: 18.5, latestYear: 2024, series: [], projection2040: 19.7 },
            NOR: { latestValue: 2.5, latestYear: 2024, series: [], projection2040: 4.1 },
          },
        },
      },
    };

    const result = scoreDataset(dataset, createConfigFromPreset('balanced'));
    const cmp = compareCountries(result, dataset, ['prt', 'NOR', 'PRT', 'UNKNOWN']);

    expect(cmp.countries.map((c) => c.iso3)).toEqual(['PRT', 'NOR']);

    const macroRow = cmp.pillarRows.find((r) => r.pillarId === 'macro')!;
    const climateRow = cmp.pillarRows.find((r) => r.pillarId === 'climate')!;
    expect(macroRow.leaderIso3).toBe('NOR');
    expect(climateRow.leaderIso3).toBe('PRT');
    expect(macroRow.spread).toBeCloseTo(100, 5);

    expect(cmp.advantagesByIso3.NOR[0].indicatorId).toBe('macro:gdp');
    expect(cmp.advantagesByIso3.PRT[0].indicatorId).toBe('clim:temp');
  });
});
