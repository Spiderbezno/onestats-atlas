import type { DatasetBundle, IndicatorDefinition, PillarId } from '../data/types';
import {
  computeDistribution,
  computePercentilesFromScores,
  normalizeValue,
  quantileSorted,
  resolveTargetRange,
} from './normalize';
import { PILLAR_ORDER } from './presets';
import { computeClimateDelta2040, computeTrend } from './trends';
import type {
  ConfidenceTier,
  CountryIndicatorScore,
  CountryScore,
  IndicatorDistribution,
  PillarScore,
  ScoringConfig,
  ScoringResult,
} from './types';

export function getConfidenceTier(coveragePercent: number): ConfidenceTier {
  if (coveragePercent >= 80) return 'High';
  if (coveragePercent >= 55) return 'Medium';
  return 'Low';
}

function getIndicatorWeight(
  indicator: IndicatorDefinition,
  config: ScoringConfig
): number {
  const override = config.indicatorWeights?.[indicator.id];
  if (override !== undefined && Number.isFinite(override)) {
    return Math.max(0, override);
  }
  return Math.max(0, indicator.defaultWeight);
}

function compareCountriesByRank(a: CountryScore, b: CountryScore): number {
  // Eligible countries always come before ineligible ones.
  if (a.meetsMinCoverage !== b.meetsMinCoverage) {
    return a.meetsMinCoverage ? -1 : 1;
  }
  const scoreA = a.compositeScore ?? -1;
  const scoreB = b.compositeScore ?? -1;
  if (Math.abs(scoreB - scoreA) > 1e-9) {
    return scoreB - scoreA;
  }
  if (Math.abs(b.coverage - a.coverage) > 1e-9) {
    return b.coverage - a.coverage;
  }
  return a.name.localeCompare(b.name);
}

/**
 * Pure, deterministic scoring engine.
 *
 * Computes cross-country winsorized distributions, per-indicator normalized scores,
 * historical trends, 2040 climate projection deltas, proportionally re-weighted pillar
 * and composite scores (never treating missing data as 0), coverage & confidence tiers,
 * and both global and region-filtered rankings.
 */
export function scoreDataset(
  dataset: DatasetBundle,
  config: ScoringConfig
): ScoringResult {
  const indicators = dataset.indicators;
  const countries = dataset.countries;

  // 1. Compute cross-country distribution & normalized scores for every indicator.
  const distributions: Record<string, IndicatorDistribution> = {};
  const normalizedByIndicator: Record<string, Record<string, number | null>> = {};
  const percentilesByIndicator: Record<string, Record<string, number | null>> = {};

  for (const indicator of indicators) {
    const seriesData = dataset.series[indicator.id];
    const values: number[] = [];

    if (seriesData) {
      for (const country of countries) {
        const obs = seriesData.valuesByIso3[country.iso3];
        if (obs && obs.latestValue !== null && Number.isFinite(obs.latestValue)) {
          values.push(obs.latestValue);
        }
      }
    }

    const dist = computeDistribution(indicator.id, values);
    if (dist) {
      distributions[indicator.id] = dist;
    }

    const normScores: Record<string, number | null> = {};
    for (const country of countries) {
      const obs = seriesData?.valuesByIso3[country.iso3];
      const raw = obs?.latestValue ?? null;
      normScores[country.iso3] = normalizeValue(
        raw,
        dist,
        indicator,
        config.idealTemp,
        config.idealTempHalfWidth
      );
    }

    normalizedByIndicator[indicator.id] = normScores;
    percentilesByIndicator[indicator.id] = computePercentilesFromScores(normScores);
  }

  // Group indicators by pillar once.
  const indicatorsByPillar: Record<PillarId, IndicatorDefinition[]> = {
    macro: [],
    quality_of_life: [],
    digital: [],
    openness: [],
    climate: [],
  };
  for (const indicator of indicators) {
    indicatorsByPillar[indicator.pillar].push(indicator);
  }

  // 2. Score every country.
  const allCountries: CountryScore[] = countries.map((country) => {
    const countryIndicators: Record<string, CountryIndicatorScore> = {};
    let totalAvailableIndicators = 0;
    const totalIndicators = indicators.length;

    for (const indicator of indicators) {
      const seriesData = dataset.series[indicator.id];
      const obs = seriesData?.valuesByIso3[country.iso3];
      const rawValue =
        obs && obs.latestValue !== null && Number.isFinite(obs.latestValue)
          ? obs.latestValue
          : null;
      const normalizedScore = normalizedByIndicator[indicator.id]?.[country.iso3] ?? null;
      const percentile = percentilesByIndicator[indicator.id]?.[country.iso3] ?? null;
      const configuredWeight = getIndicatorWeight(indicator, config);
      const effectiveWeight = normalizedScore !== null ? configuredWeight : 0;

      if (normalizedScore !== null) {
        totalAvailableIndicators += 1;
      }

      const targetRange = resolveTargetRange(
        indicator,
        config.idealTemp,
        config.idealTempHalfWidth
      );
      const trend = obs?.series
        ? computeTrend(obs.series, indicator.direction, targetRange)
        : null;
      const climateDelta2040 = computeClimateDelta2040(obs);

      countryIndicators[indicator.id] = {
        indicatorId: indicator.id,
        pillar: indicator.pillar,
        rawValue,
        latestYear: obs?.latestYear ?? null,
        normalizedScore,
        percentile,
        effectiveWeight,
        trend,
        climateDelta2040,
        series: obs?.series ?? [],
        projection2040: obs?.projection2040 ?? null,
      };
    }

    // Aggregate per pillar with proportional re-weighting over available indicators.
    const pillarScores = {} as Record<PillarId, PillarScore>;

    for (const pillarId of PILLAR_ORDER) {
      const pillarIndicators = indicatorsByPillar[pillarId];
      let weightedSum = 0;
      let weightSum = 0;
      let availableInPillar = 0;

      for (const indicator of pillarIndicators) {
        const indScore = countryIndicators[indicator.id];
        if (indScore.normalizedScore !== null) {
          availableInPillar += 1;
          if (indScore.effectiveWeight > 0) {
            weightedSum += indScore.normalizedScore * indScore.effectiveWeight;
            weightSum += indScore.effectiveWeight;
          }
        }
      }

      const pillarCoverage =
        pillarIndicators.length > 0
          ? (availableInPillar / pillarIndicators.length) * 100
          : 0;

      const score = weightSum > 0 ? weightedSum / weightSum : null;

      pillarScores[pillarId] = {
        pillarId,
        score,
        coverage: pillarCoverage,
        availableIndicators: availableInPillar,
        totalIndicators: pillarIndicators.length,
        contribution: 0,
        effectiveWeight: 0,
      };
    }

    // Aggregate composite score across pillars with proportional re-weighting.
    let activePillarWeightSum = 0;
    for (const pillarId of PILLAR_ORDER) {
      const configuredPillarWeight = Math.max(0, config.pillarWeights[pillarId] ?? 0);
      if (configuredPillarWeight > 0 && pillarScores[pillarId].score !== null) {
        activePillarWeightSum += configuredPillarWeight;
      }
    }

    let compositeScore: number | null = null;
    if (activePillarWeightSum > 0) {
      let compositeSum = 0;
      for (const pillarId of PILLAR_ORDER) {
        const configuredPillarWeight = Math.max(0, config.pillarWeights[pillarId] ?? 0);
        const pillarScore = pillarScores[pillarId];
        if (configuredPillarWeight > 0 && pillarScore.score !== null) {
          const effWeight = configuredPillarWeight / activePillarWeightSum;
          const contribution = pillarScore.score * effWeight;
          pillarScore.effectiveWeight = effWeight;
          pillarScore.contribution = contribution;
          compositeSum += contribution;
        }
      }
      compositeScore = compositeSum;
    }

    // Identify top strength and top weakness among pillars with data.
    let topStrength: { pillarId: PillarId; score: number } | null = null;
    let topWeakness: { pillarId: PillarId; score: number } | null = null;
    for (const pillarId of PILLAR_ORDER) {
      const s = pillarScores[pillarId].score;
      if (s === null) continue;
      if (!topStrength || s > topStrength.score) {
        topStrength = { pillarId, score: s };
      }
      if (!topWeakness || s < topWeakness.score) {
        topWeakness = { pillarId, score: s };
      }
    }

    const coverage =
      totalIndicators > 0 ? (totalAvailableIndicators / totalIndicators) * 100 : 0;
    const confidence = getConfidenceTier(coverage);
    const meetsMinCoverage =
      compositeScore !== null && coverage >= config.minCoverage - 1e-9;

    return {
      iso3: country.iso3,
      iso2: country.iso2,
      numericCode: country.numericCode,
      name: country.name,
      region: country.region,
      subregion: country.subregion,
      rank: null,
      globalRank: null,
      compositeScore,
      coverage,
      availableIndicators: totalAvailableIndicators,
      totalIndicators,
      confidence,
      meetsMinCoverage,
      pillars: pillarScores,
      indicators: countryIndicators,
      topStrength,
      topWeakness,
    };
  });

  // 3. Assign deterministic global rankings.
  allCountries.sort(compareCountriesByRank);
  let nextGlobalRank = 1;
  for (const country of allCountries) {
    if (country.meetsMinCoverage) {
      country.globalRank = nextGlobalRank;
      nextGlobalRank += 1;
    }
  }

  // 4. Filter by region and assign view rankings.
  const rankedCountries: CountryScore[] = [];
  let nextRank = 1;
  for (const country of allCountries) {
    const matchesRegion =
      config.regionFilter === 'Global' || country.region === config.regionFilter;
    if (matchesRegion && country.meetsMinCoverage) {
      country.rank = nextRank;
      nextRank += 1;
      rankedCountries.push(country);
    }
  }

  // 5. Build fast lookup maps and summary statistics.
  const byIso3: Record<string, CountryScore> = {};
  const byNumericCode: Record<string, CountryScore> = {};
  let coverageSum = 0;

  for (const country of allCountries) {
    byIso3[country.iso3] = country;
    byNumericCode[country.numericCode] = country;
    coverageSum += country.coverage;
  }

  const rankedScoresSorted = rankedCountries
    .map((c) => c.compositeScore)
    .filter((s): s is number => s !== null)
    .sort((a, b) => a - b);

  const medianCompositeScore =
    rankedScoresSorted.length > 0 ? quantileSorted(rankedScoresSorted, 0.5) : null;

  return {
    allCountries,
    rankedCountries,
    byIso3,
    byNumericCode,
    distributions,
    summary: {
      totalCountries: allCountries.length,
      eligibleCountries: nextGlobalRank - 1,
      filteredCountries: rankedCountries.length,
      medianCompositeScore,
      averageCoverage: allCountries.length > 0 ? coverageSum / allCountries.length : 0,
    },
  };
}
