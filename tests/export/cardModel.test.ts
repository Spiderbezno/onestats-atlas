import { describe, expect, it } from 'vitest';
import type { PillarId, RegionId } from '../../src/data/types';
import { createConfigFromPreset } from '../../src/engine/presets';
import type {
  CountryScore,
  HeadToHeadComparison,
  PillarScore,
} from '../../src/engine/types';
import {
  COMPARISON_SERIES_COLORS,
  buildComparisonCardModel,
  buildTop3CardModel,
} from '../../src/export';

function makePillarScores(scores: Record<PillarId, number | null>): Record<PillarId, PillarScore> {
  const entries = (Object.keys(scores) as PillarId[]).map((pillarId) => [
    pillarId,
    {
      pillarId,
      score: scores[pillarId],
      coverage: scores[pillarId] === null ? 0 : 100,
      availableIndicators: scores[pillarId] === null ? 0 : 3,
      totalIndicators: 3,
      contribution: (scores[pillarId] ?? 0) * 0.2,
      effectiveWeight: 0.2,
    },
  ]);
  return Object.fromEntries(entries) as Record<PillarId, PillarScore>;
}

function makeCountry(
  iso3: string,
  name: string,
  region: RegionId,
  rank: number,
  compositeScore: number,
  coverage: number,
  pillarScores: Record<PillarId, number | null>
): CountryScore {
  return {
    iso3,
    iso2: iso3.slice(0, 2),
    numericCode: '000',
    name,
    region,
    subregion: region,
    rank,
    globalRank: rank,
    compositeScore,
    coverage,
    availableIndicators: 16,
    totalIndicators: 17,
    confidence: 'High',
    meetsMinCoverage: true,
    pillars: makePillarScores(pillarScores),
    indicators: {},
    topStrength: { pillarId: 'quality_of_life', score: 90 },
    topWeakness: { pillarId: 'openness', score: 65 },
  };
}

const SAMPLE_COUNTRIES: CountryScore[] = [
  makeCountry('CHE', 'Switzerland', 'Europe', 1, 86.4, 94.1, {
    macro: 91.2,
    quality_of_life: 92.5,
    digital: 88.0,
    openness: 82.4,
    climate: 78.0,
  }),
  makeCountry('PRT', 'Portugal', 'Europe', 2, 81.9, 100, {
    macro: 74.5,
    quality_of_life: 84.0,
    digital: 82.2,
    openness: 76.1,
    climate: 92.8,
  }),
  makeCountry('SGP', 'Singapore', 'Asia-Pacific', 3, 80.5, 88.2, {
    macro: 94.0,
    quality_of_life: 89.0,
    digital: 91.5,
    openness: 95.2,
    climate: null,
  }),
  makeCountry('ESP', 'Spain', 'Europe', 4, 79.1, 100, {
    macro: 72.0,
    quality_of_life: 86.0,
    digital: 83.0,
    openness: 75.0,
    climate: 79.5,
  }),
];

describe('buildTop3CardModel', () => {
  it('builds an English Top 3 card model with normalized weights and 5-pillar bars', () => {
    const config = createConfigFromPreset('digital_nomad', {
      regionFilter: 'Europe',
    });

    const model = buildTop3CardModel({
      countries: SAMPLE_COUNTRIES,
      config,
      locale: 'en',
      generatedAt: '2026-04-16T12:00:00Z',
      eligibleCount: 42,
    });

    expect(model.locale).toBe('en');
    expect(model.title).toBe('Top 3 Ranked Nations');
    expect(model.profileLabel).toBe('Digital Nomad');
    expect(model.regionLabel).toBe('Europe');
    expect(model.subtitleLine).toContain('Profile: Digital Nomad');
    expect(model.subtitleLine).toContain('Region: Europe');
    expect(model.subtitleLine).toContain('42 nations ranked');

    // Slices to Top 3
    expect(model.countries).toHaveLength(3);
    expect(model.countries.map((c) => c.iso3)).toEqual(['CHE', 'PRT', 'SGP']);
    expect(model.countries[0].formattedScore).toBe('86.4');
    expect(model.countries[0].coverageLabel).toBe('94% coverage');
    expect(model.countries[0].pillars).toHaveLength(5);

    // Null pillar score formats cleanly as em dash
    const sgpClimate = model.countries[2].pillars.find((p) => p.pillarId === 'climate');
    expect(sgpClimate?.formattedScore).toBe('—');

    // Weight chips match digital_nomad (10/25/35/10/20)
    expect(model.weightChips.map((w) => w.weightPercent)).toEqual([10, 25, 35, 10, 20]);
    expect(model.generatedLabel).toContain('2026');
    expect(model.attribution).toContain('OneStats');
  });

  it('builds a Spanish Top 3 card model with professional neutral Spanish labels', () => {
    const config = createConfigFromPreset('climate_2040', {
      regionFilter: 'Americas',
    });

    const model = buildTop3CardModel({
      countries: SAMPLE_COUNTRIES.slice(0, 2),
      config,
      locale: 'es',
      generatedAt: '2026-04-16T12:00:00Z',
      eligibleCount: 28,
    });

    expect(model.locale).toBe('es');
    expect(model.kicker).toContain('ÍNDICE EDITORIAL');
    expect(model.title).toBe('Los 3 Países Mejor Clasificados');
    expect(model.profileLabel).toBe('Resiliencia Climática 2040');
    expect(model.regionLabel).toBe('América');
    expect(model.subtitleLine).toContain('Perfil: Resiliencia Climática 2040');
    expect(model.subtitleLine).toContain('Región: América');
    expect(model.subtitleLine).toContain('28 países clasificados');
    expect(model.countries[0].regionLabel).toBe('Europa');
    expect(model.countries[0].coverageLabel).toBe('94% cobertura');
    expect(model.weightChips[1].shortTitle).toBe('Calidad de Vida');
    expect(model.generatedLabel).toContain('Generado el');
  });
});

describe('buildComparisonCardModel', () => {
  const sampleComparison: HeadToHeadComparison = {
    countries: [SAMPLE_COUNTRIES[0], SAMPLE_COUNTRIES[1], SAMPLE_COUNTRIES[2]],
    overallLeaderIso3: 'CHE',
    pillarRows: [
      {
        pillarId: 'macro',
        title: 'Macroeconomics & Purchasing Power',
        shortTitle: 'Macro',
        scoresByIso3: { CHE: 91.2, PRT: 74.5, SGP: 94.0 },
        leaderIso3: 'SGP',
        spread: 19.5,
      },
      {
        pillarId: 'quality_of_life',
        title: 'Quality of Life & Demographics',
        shortTitle: 'Quality of Life',
        scoresByIso3: { CHE: 92.5, PRT: 84.0, SGP: 89.0 },
        leaderIso3: 'CHE',
        spread: 8.5,
      },
      {
        pillarId: 'digital',
        title: 'Digital & Modern Infrastructure',
        shortTitle: 'Digital',
        scoresByIso3: { CHE: 88.0, PRT: 82.2, SGP: 91.5 },
        leaderIso3: 'SGP',
        spread: 9.3,
      },
      {
        pillarId: 'openness',
        title: 'Economic Openness & Trade',
        shortTitle: 'Openness',
        scoresByIso3: { CHE: 82.4, PRT: 76.1, SGP: 95.2 },
        leaderIso3: 'SGP',
        spread: 19.1,
      },
      {
        pillarId: 'climate',
        title: 'Climate & 2040 Resilience',
        shortTitle: 'Climate 2040',
        scoresByIso3: { CHE: 78.0, PRT: 92.8, SGP: null },
        leaderIso3: 'PRT',
        spread: 14.8,
      },
    ],
    indicatorRows: [],
    advantagesByIso3: {
      CHE: [
        {
          indicatorId: 'wb:SP.DYN.LE00.IN',
          title: 'Life Expectancy at Birth',
          scoreLead: 6.4,
        },
      ],
      PRT: [
        {
          indicatorId: 'cckp:tas',
          title: 'Annual Mean Temperature',
          scoreLead: 14.2,
        },
      ],
      SGP: [
        {
          indicatorId: 'custom:solar.idx',
          title: 'Custom Solar Index',
          scoreLead: 11.8,
        },
      ],
    },
  };

  it('builds a localized English Comparison card model for 3 pinned countries', () => {
    const config = createConfigFromPreset('balanced');
    const model = buildComparisonCardModel({
      comparison: sampleComparison,
      config,
      locale: 'en',
      generatedAt: '2026-04-16T12:00:00Z',
    });

    expect(model.title).toBe('Country Comparison');
    expect(model.countriesHeadline).toBe('Switzerland  vs.  Portugal  vs.  Singapore');
    expect(model.leaderBadgeLabel).toBe('Overall Leader: Switzerland');
    expect(model.profileMeta).toBe('Balanced Global · Global');
    expect(model.countries).toHaveLength(3);
    expect(model.countries.map((c) => c.color)).toEqual([...COMPARISON_SERIES_COLORS]);
    expect(model.countries[0].isLeader).toBe(true);
    expect(model.countries[0].advantages[0].label).toBe('Life Expectancy');
    expect(model.countries[0].advantages[0].leadLabel).toBe('+6.4 pts');
    expect(model.countries[2].advantages[0].label).toBe('Custom Solar Index');
    expect(model.pillarRows).toHaveLength(5);
    expect(model.pillarRows[4].scores[2].formattedScore).toBe('—');
  });

  it('builds a localized Spanish Comparison card model with translated pillars and advantages', () => {
    const config = createConfigFromPreset('family_stability', {
      regionFilter: 'Europe',
    });
    const model = buildComparisonCardModel({
      comparison: sampleComparison,
      config,
      locale: 'es',
      generatedAt: '2026-04-16T12:00:00Z',
    });

    expect(model.title).toBe('Comparativa de Países');
    expect(model.leaderBadgeLabel).toBe('Líder General: Switzerland');
    expect(model.profileMeta).toBe('Familia y Estabilidad · Europa');
    expect(model.pillarsSectionLabel).toBe('Puntuación por Pilares (0–100)');
    expect(model.countries[0].advantages[0].label).toBe('Esperanza de Vida');
    expect(model.countries[1].advantages[0].label).toBe('Temp. Media');
    expect(model.pillarRows[1].shortTitle).toBe('Calidad de Vida');
    expect(model.pillarRows[3].shortTitle).toBe('Apertura');
  });
});
