import { INDICATOR_BY_ID } from '../data/indicators';
import { PILLAR_BY_ID } from '../data/pillars';
import { PILLAR_ORDER } from '../engine/presets';
import type { PillarWeights } from '../engine/types';
import {
  getIndicatorLabel,
  getPillarLabel,
  getPresetLabel,
  getRegionLabel,
  translate,
} from '../i18n/helpers';
import type { Locale } from '../i18n/types';
import type {
  ComparisonCardAdvantage,
  ComparisonCardCountryEntry,
  ComparisonCardModel,
  ComparisonCardParams,
  ComparisonCardPillarRow,
  Top3CardCountryEntry,
  Top3CardModel,
  Top3CardParams,
  Top3CardPillarBar,
  Top3CardWeightChip,
} from './types';

export const COMPARISON_SERIES_COLORS: readonly string[] = [
  '#1E5B63', // Deep cartographic teal
  '#C84B31', // Swiss vermilion
  '#A86A2A', // Archival ochre
] as const;

function formatScoreValue(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return '—';
  }
  return score.toFixed(1);
}

export function formatCardDate(
  input: string | Date | undefined,
  locale: Locale
): string {
  const date =
    input instanceof Date
      ? input
      : typeof input === 'string'
        ? new Date(input)
        : new Date();

  if (Number.isNaN(date.getTime())) {
    return typeof input === 'string' ? input : '';
  }

  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function buildNormalizedWeightChips(
  pillarWeights: PillarWeights,
  locale: Locale
): Top3CardWeightChip[] {
  const rawTotal = PILLAR_ORDER.reduce(
    (sum, id) => sum + Math.max(0, Number(pillarWeights[id] ?? 0)),
    0
  );

  return PILLAR_ORDER.map((pillarId) => {
    const raw = Math.max(0, Number(pillarWeights[pillarId] ?? 0));
    const weightPercent = rawTotal > 0 ? Math.round((raw / rawTotal) * 100) : 20;
    return {
      pillarId,
      shortTitle: getPillarLabel(pillarId, locale).shortTitle,
      weightPercent,
      color: PILLAR_BY_ID[pillarId]?.color ?? '#1E5B63',
    };
  });
}

/**
 * Pure data/layout model builder for the Top 3 editorial PNG share card.
 * Fully testable in Node/Vitest without a DOM canvas.
 */
export function buildTop3CardModel(params: Top3CardParams): Top3CardModel {
  const locale: Locale = params.locale ?? 'en';
  const presetInfo = getPresetLabel(params.config.presetId, locale);
  const regionLabel = getRegionLabel(params.config.regionFilter, locale);

  const profilePrefix = translate(locale, 'export.top3.profile');
  const regionPrefix = translate(locale, 'export.top3.region');
  const subtitleParts = [
    `${profilePrefix}: ${presetInfo.name}`,
    `${regionPrefix}: ${regionLabel}`,
  ];
  if (typeof params.eligibleCount === 'number' && params.eligibleCount > 0) {
    subtitleParts.push(
      translate(locale, 'export.top3.nationsRanked', {
        count: params.eligibleCount,
      })
    );
  }

  const top3 = params.countries.slice(0, 3);
  const countries: Top3CardCountryEntry[] = top3.map((country, index) => {
    const coveragePercent = Math.round(
      Math.max(0, Math.min(100, country.coverage))
    );
    const pillars: Top3CardPillarBar[] = PILLAR_ORDER.map((pillarId) => {
      const pScore = country.pillars[pillarId]?.score ?? null;
      return {
        pillarId,
        shortTitle: getPillarLabel(pillarId, locale).shortTitle,
        score: pScore,
        formattedScore: formatScoreValue(pScore),
        color: PILLAR_BY_ID[pillarId]?.color ?? '#1E5B63',
      };
    });

    return {
      rank: country.rank ?? index + 1,
      iso3: country.iso3,
      name: country.name,
      regionLabel: getRegionLabel(country.region, locale),
      compositeScore: country.compositeScore,
      formattedScore: formatScoreValue(country.compositeScore),
      coveragePercent,
      coverageLabel: translate(locale, 'export.top3.coverage', {
        pct: coveragePercent,
      }),
      pillars,
    };
  });

  const formattedDate = formatCardDate(params.generatedAt, locale);

  return {
    locale,
    kicker: translate(locale, 'export.top3.kicker'),
    title: params.title ?? translate(locale, 'export.top3.title'),
    profileLabel: presetInfo.name,
    regionLabel,
    subtitleLine: subtitleParts.join('  ·  '),
    scoreLabel: translate(locale, 'export.top3.score'),
    weightsLabel: translate(locale, 'export.top3.weights'),
    weightChips: buildNormalizedWeightChips(params.config.pillarWeights, locale),
    countries,
    emptyMessage: translate(locale, 'export.top3.empty'),
    attribution: translate(locale, 'export.footer.attribution'),
    generatedLabel: translate(locale, 'export.footer.generated', {
      date: formattedDate,
    }),
  };
}

/**
 * Pure data/layout model builder for the Head-to-Head Comparison PNG share card.
 * Fully testable in Node/Vitest without a DOM canvas.
 */
export function buildComparisonCardModel(
  params: ComparisonCardParams
): ComparisonCardModel {
  const locale: Locale = params.locale ?? 'en';
  const pinned = params.comparison.countries.slice(0, 3);

  const colorByIso3: Record<string, string> = {};
  pinned.forEach((c, idx) => {
    colorByIso3[c.iso3] =
      COMPARISON_SERIES_COLORS[idx % COMPARISON_SERIES_COLORS.length];
  });

  const leaderCountry = params.comparison.overallLeaderIso3
    ? pinned.find((c) => c.iso3 === params.comparison.overallLeaderIso3)
    : undefined;

  const countries: ComparisonCardCountryEntry[] = pinned.map((country) => {
    const rawAdvantages = params.comparison.advantagesByIso3[country.iso3] ?? [];
    const advantages: ComparisonCardAdvantage[] = rawAdvantages
      .slice(0, 2)
      .map((adv) => {
        const indDef = INDICATOR_BY_ID[adv.indicatorId];
        const localizedLabel = indDef
          ? getIndicatorLabel(indDef, locale).shortTitle
          : adv.title;
        return {
          indicatorId: adv.indicatorId,
          label: localizedLabel,
          leadLabel: translate(locale, 'compare.leadBy', {
            pts: adv.scoreLead.toFixed(1),
          }),
          scoreLead: adv.scoreLead,
        };
      });

    const coveragePercent = Math.round(
      Math.max(0, Math.min(100, country.coverage))
    );

    return {
      iso3: country.iso3,
      name: country.name,
      regionLabel: getRegionLabel(country.region, locale),
      rankLabel:
        country.globalRank !== null
          ? `#${country.globalRank}`
          : translate(locale, 'map.tooltip.unranked'),
      compositeScore: country.compositeScore,
      formattedScore: formatScoreValue(country.compositeScore),
      coverageLabel: translate(locale, 'export.top3.coverage', {
        pct: coveragePercent,
      }),
      isLeader: country.iso3 === params.comparison.overallLeaderIso3,
      color: colorByIso3[country.iso3],
      advantages,
    };
  });

  const pillarRows: ComparisonCardPillarRow[] = PILLAR_ORDER.map((pillarId) => {
    const existingRow = params.comparison.pillarRows.find(
      (r) => r.pillarId === pillarId
    );
    const scores = pinned.map((country) => {
      const score =
        existingRow?.scoresByIso3[country.iso3] ??
        country.pillars[pillarId]?.score ??
        null;
      return {
        iso3: country.iso3,
        score,
        formattedScore: formatScoreValue(score),
        color: colorByIso3[country.iso3],
      };
    });

    return {
      pillarId,
      shortTitle: getPillarLabel(pillarId, locale).shortTitle,
      scores,
      leaderIso3: existingRow?.leaderIso3 ?? null,
    };
  });

  let profileMeta: string | null = null;
  if (params.config) {
    const presetName = getPresetLabel(params.config.presetId, locale).name;
    const regionName = getRegionLabel(params.config.regionFilter, locale);
    profileMeta = `${presetName} · ${regionName}`;
  }

  const formattedDate = formatCardDate(params.generatedAt, locale);

  return {
    locale,
    kicker: translate(locale, 'export.compare.kicker'),
    title: params.title ?? translate(locale, 'export.compare.title'),
    countriesHeadline: pinned.map((c) => c.name).join('  vs.  '),
    profileMeta,
    leaderBadgeLabel: leaderCountry
      ? `${translate(locale, 'export.compare.leader')}: ${leaderCountry.name}`
      : null,
    compositeLabel: translate(locale, 'export.compare.composite'),
    pillarsSectionLabel: translate(locale, 'export.compare.pillars'),
    advantagesSectionLabel: translate(locale, 'export.compare.advantages'),
    noAdvantagesLabel: translate(locale, 'export.compare.noAdvantages'),
    countries,
    pillarRows,
    attribution: translate(locale, 'export.footer.attribution'),
    generatedLabel: translate(locale, 'export.footer.generated', {
      date: formattedDate,
    }),
  };
}
