import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DatasetBundle } from '../../src/data/types';
import {
  compareCountries,
  createConfigFromPreset,
  PRESET_PROFILES,
  scoreDataset,
} from '../../src/engine';

describe('engine against live OneStats snapshot', () => {
  const snapshotPath = resolve(
    process.cwd(),
    'public/data/onestats-snapshot.json'
  );
  const bundle = JSON.parse(readFileSync(snapshotPath, 'utf-8')) as DatasetBundle;

  it('scores all real countries deterministically with no NaN values across all 5 presets', () => {
    const top10ByPreset: Record<string, string[]> = {};

    for (const preset of PRESET_PROFILES) {
      const result = scoreDataset(bundle, createConfigFromPreset(preset.id));
      expect(result.allCountries.length).toBe(bundle.countries.length);
      expect(result.rankedCountries.length).toBeGreaterThan(100);

      for (const country of result.allCountries) {
        if (country.compositeScore !== null) {
          expect(Number.isFinite(country.compositeScore)).toBe(true);
          expect(country.compositeScore).toBeGreaterThanOrEqual(0);
          expect(country.compositeScore).toBeLessThanOrEqual(100);
        }
        expect(country.coverage).toBeGreaterThanOrEqual(0);
        expect(country.coverage).toBeLessThanOrEqual(100);
      }

      top10ByPreset[preset.id] = result.rankedCountries.slice(0, 10).map((c) => c.iso3);
    }

    // Different strategic presets should genuinely shift top-10 rankings
    expect(top10ByPreset.long_term_investor).not.toEqual(top10ByPreset.climate_2040);
  });

  it('computes real 2040 climate warming deltas and head-to-head comparisons', () => {
    const result = scoreDataset(bundle, createConfigFromPreset('balanced'));
    const prt = result.byIso3.PRT;
    expect(prt).toBeDefined();
    expect(prt.indicators['cckp:tas']?.climateDelta2040).not.toBeNull();
    expect(prt.indicators['cckp:tas']?.climateDelta2040?.delta).toBeGreaterThan(0);

    const cmp = compareCountries(result, bundle, ['PRT', 'JPN', 'CAN']);
    expect(cmp.countries).toHaveLength(3);
    expect(cmp.overallLeaderIso3).not.toBeNull();
    expect(cmp.pillarRows).toHaveLength(5);
    expect(cmp.indicatorRows.length).toBe(bundle.indicators.length);
  });
});
