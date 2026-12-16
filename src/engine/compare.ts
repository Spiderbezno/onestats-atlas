import type { DatasetBundle } from '../data/types';
import { PILLAR_ORDER } from './presets';
import type {
  CountryAdvantage,
  CountryScore,
  HeadToHeadComparison,
  IndicatorComparisonCell,
  IndicatorComparisonRow,
  PillarComparisonRow,
  ScoringResult,
} from './types';

function findLeaderAndSpread(
  scoresByIso3: Record<string, number | null>
): { leaderIso3: string | null; spread: number | null } {
  let leaderIso3: string | null = null;
  let maxScore = -Infinity;
  let minScore = Infinity;
  let validCount = 0;

  for (const [iso3, score] of Object.entries(scoresByIso3)) {
    if (score === null || !Number.isFinite(score)) continue;
    validCount += 1;
    if (score > maxScore) {
      maxScore = score;
      leaderIso3 = iso3;
    }
    if (score < minScore) {
      minScore = score;
    }
  }

  if (validCount === 0) {
    return { leaderIso3: null, spread: null };
  }

  const spread = validCount >= 2 ? maxScore - minScore : 0;
  return { leaderIso3, spread };
}

/**
 * Builds a structured head-to-head comparison matrix for 2-3 (or any list of)
 * pinned countries, including per-pillar leaders, per-indicator breakdowns, and
 * each country's strongest comparative advantages.
 */
export function compareCountries(
  result: ScoringResult,
  dataset: DatasetBundle,
  iso3Codes: readonly string[]
): HeadToHeadComparison {
  const seen = new Set<string>();
  const countries: CountryScore[] = [];

  for (const rawCode of iso3Codes) {
    const code = rawCode.trim().toUpperCase();
    if (!code || seen.has(code)) continue;
    const country = result.byIso3[code];
    if (country) {
      seen.add(code);
      countries.push(country);
    }
  }

  // Overall composite leader
  const compositeMap: Record<string, number | null> = {};
  for (const country of countries) {
    compositeMap[country.iso3] = country.compositeScore;
  }
  const { leaderIso3: overallLeaderIso3 } = findLeaderAndSpread(compositeMap);

  const pillarMetaById = Object.fromEntries(dataset.pillars.map((p) => [p.id, p]));

  // Pillar comparison rows
  const pillarRows: PillarComparisonRow[] = PILLAR_ORDER.map((pillarId) => {
    const scoresByIso3: Record<string, number | null> = {};
    for (const country of countries) {
      scoresByIso3[country.iso3] = country.pillars[pillarId]?.score ?? null;
    }
    const { leaderIso3, spread } = findLeaderAndSpread(scoresByIso3);
    const meta = pillarMetaById[pillarId];
    return {
      pillarId,
      title: meta?.title ?? pillarId,
      shortTitle: meta?.shortTitle ?? pillarId,
      scoresByIso3,
      leaderIso3,
      spread,
    };
  });

  // Indicator comparison rows
  const indicatorRows: IndicatorComparisonRow[] = dataset.indicators.map((indicator) => {
    const valuesByIso3: Record<string, IndicatorComparisonCell> = {};
    const scoresByIso3: Record<string, number | null> = {};

    for (const country of countries) {
      const indScore = country.indicators[indicator.id];
      valuesByIso3[country.iso3] = {
        rawValue: indScore?.rawValue ?? null,
        latestYear: indScore?.latestYear ?? null,
        normalizedScore: indScore?.normalizedScore ?? null,
        trend: indScore?.trend ?? null,
        climateDelta2040: indScore?.climateDelta2040 ?? null,
      };
      scoresByIso3[country.iso3] = indScore?.normalizedScore ?? null;
    }

    const { leaderIso3, spread: scoreSpread } = findLeaderAndSpread(scoresByIso3);

    return {
      indicatorId: indicator.id,
      pillar: indicator.pillar,
      title: indicator.title,
      shortTitle: indicator.shortTitle,
      unit: indicator.unit,
      format: indicator.format,
      decimals: indicator.decimals,
      source: indicator.source,
      direction: indicator.direction,
      valuesByIso3,
      leaderIso3,
      scoreSpread,
    };
  });

  // Top comparative advantages per country (relative to the mean of peers)
  const advantagesByIso3: Record<string, CountryAdvantage[]> = {};
  for (const country of countries) {
    const advantages: CountryAdvantage[] = [];

    if (countries.length >= 2) {
      for (const row of indicatorRows) {
        const myScore = row.valuesByIso3[country.iso3]?.normalizedScore;
        if (myScore === null || myScore === undefined) continue;

        const peerScores: number[] = [];
        for (const other of countries) {
          if (other.iso3 === country.iso3) continue;
          const peerScore = row.valuesByIso3[other.iso3]?.normalizedScore;
          if (peerScore !== null && peerScore !== undefined) {
            peerScores.push(peerScore);
          }
        }

        if (peerScores.length === 0) continue;
        const peerAvg = peerScores.reduce((sum, v) => sum + v, 0) / peerScores.length;
        const lead = myScore - peerAvg;

        if (lead > 0.5) {
          advantages.push({
            indicatorId: row.indicatorId,
            title: row.shortTitle,
            scoreLead: lead,
          });
        }
      }
    }

    advantages.sort((a, b) => b.scoreLead - a.scoreLead);
    advantagesByIso3[country.iso3] = advantages.slice(0, 3);
  }

  return {
    countries,
    overallLeaderIso3,
    pillarRows,
    indicatorRows,
    advantagesByIso3,
  };
}
