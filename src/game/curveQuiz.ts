import type {
  CountryMetadata,
  DatasetBundle,
  IndicatorDefinition,
  PillarId,
  RegionId,
  TimeSeriesPoint,
} from '../data/types';
import { createConfigFromPreset, scoreDataset } from '../engine';
import type { CountryScore } from '../engine';
import { createPracticeSeed, getDailySeed, getTodayDateKey } from './daily';
import { createPRNG, type PRNG } from './prng';
import type {
  CurveMysteryChallenge,
  CurveMysteryClue,
  CurveMysteryEvaluation,
  CurveMysteryOption,
  CurveMysteryRound,
  CurveMysterySeries,
  GameSessionKind,
} from './types';

export const CURVE_MYSTERY_DAILY_ROUNDS = 3;
export const CURVE_MYSTERY_MIN_INDICATORS = 14;
export const CURVE_MYSTERY_MIN_POINTS = 5;

const PREFERRED_CURVE_INDICATOR_IDS: readonly string[] = [
  'wb:NY.GDP.PCAP.PP.CD',
  'wb:SP.DYN.LE00.IN',
  'wb:IT.NET.USER.ZS',
  'cckp:tas',
  'ember:clean.share',
  'wb:IT.NET.BBND.P2',
  'wb:NE.TRD.GNFS.ZS',
  'wb:SH.XPD.CHEX.GD.ZS',
  'wb:SL.UEM.TOTL.ZS',
  'wb:SE.TER.ENRR',
  'imf:NGDP_RPCH',
];

const NEIGHBORING_REGIONS: Record<RegionId, readonly RegionId[]> = {
  Europe: ['MENA', 'Americas', 'Asia-Pacific', 'Africa'],
  Americas: ['Europe', 'Asia-Pacific', 'MENA', 'Africa'],
  'Asia-Pacific': ['MENA', 'Americas', 'Europe', 'Africa'],
  Africa: ['MENA', 'Europe', 'Asia-Pacific', 'Americas'],
  MENA: ['Europe', 'Africa', 'Asia-Pacific', 'Americas'],
};

const REGION_LABELS_ES: Record<RegionId, string> = {
  Europe: 'Europa',
  Americas: 'América',
  'Asia-Pacific': 'Asia-Pacífico',
  Africa: 'África',
  MENA: 'Oriente Medio y Norte de África',
};

const PILLAR_LABELS_EN: Record<PillarId, string> = {
  macro: 'Macroeconomics & Purchasing Power',
  quality_of_life: 'Quality of Life & Demographics',
  digital: 'Digital & Modern Infrastructure',
  openness: 'Economic Openness & Trade',
  climate: 'Climate & 2040 Resilience',
};

const PILLAR_LABELS_ES: Record<PillarId, string> = {
  macro: 'Macroeconomía y Poder Adquisitivo',
  quality_of_life: 'Calidad de Vida y Demografía',
  digital: 'Infraestructura Digital y Moderna',
  openness: 'Apertura Económica y Comercio',
  climate: 'Clima y Resiliencia 2040',
};

export interface CurveMysteryChallengeOptions {
  /** YYYY-MM-DD date key for daily mode (defaults to today's local date). */
  dateKey?: string;
  /** Explicit seed override (useful for practice mode or deterministic tests). */
  seed?: string;
  /** Session kind: 'daily' or 'practice' (defaults to 'daily'). */
  kind?: GameSessionKind;
  /** Number of rounds to generate (defaults to 3). */
  roundCount?: number;
}

interface CountryCurveProfile {
  country: CountryMetadata;
  validIndicatorCount: number;
  richCurves: CurveMysterySeries[];
}

function toOption(country: CountryMetadata): CurveMysteryOption {
  return {
    iso3: country.iso3,
    iso2: country.iso2,
    name: country.name,
    region: country.region,
    subregion: country.subregion,
  };
}

function formatNumber(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

function formatIndicatorStat(value: number, indicator: IndicatorDefinition): string {
  if (indicator.format === 'currency') {
    return `$${Math.round(value).toLocaleString('en-US')}`;
  }
  if (indicator.format === 'percent') {
    return `${formatNumber(value, indicator.decimals)}%`;
  }
  if (indicator.format === 'temperature') {
    return `${formatNumber(value, indicator.decimals)}°C`;
  }
  if (indicator.format === 'years') {
    return `${formatNumber(value, indicator.decimals)} yrs`;
  }
  if (indicator.format === 'days') {
    return `${formatNumber(value, indicator.decimals)} days`;
  }
  return `${formatNumber(value, indicator.decimals)} ${indicator.unit}`.trim();
}

function formatIndicatorStatEs(value: number, indicator: IndicatorDefinition): string {
  if (indicator.format === 'currency') {
    return `$${Math.round(value).toLocaleString('en-US')}`;
  }
  if (indicator.format === 'percent') {
    return `${formatNumber(value, indicator.decimals)}%`;
  }
  if (indicator.format === 'temperature') {
    return `${formatNumber(value, indicator.decimals)}°C`;
  }
  if (indicator.format === 'years') {
    return `${formatNumber(value, indicator.decimals)} años`;
  }
  if (indicator.format === 'days') {
    return `${formatNumber(value, indicator.decimals)} días`;
  }
  return `${formatNumber(value, indicator.decimals)} ${indicator.unit}`.trim();
}

function buildCountryCurveProfiles(dataset: DatasetBundle): CountryCurveProfile[] {
  const sortedCountries = dataset.countries
    .slice()
    .sort((a, b) => a.iso3.localeCompare(b.iso3));
  const sortedIndicators = dataset.indicators
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));

  const profiles: CountryCurveProfile[] = [];

  for (const country of sortedCountries) {
    let validIndicatorCount = 0;
    const richCurves: CurveMysterySeries[] = [];

    for (const indicator of sortedIndicators) {
      const obs = dataset.series[indicator.id]?.valuesByIso3[country.iso3];
      if (!obs || obs.latestValue === null || !Number.isFinite(obs.latestValue)) {
        continue;
      }
      validIndicatorCount += 1;

      if (indicator.isProjection) {
        continue;
      }

      const validPoints: TimeSeriesPoint[] = obs.series
        .filter((p) => Number.isFinite(p.year) && Number.isFinite(p.value))
        .slice()
        .sort((a, b) => a.year - b.year);

      if (validPoints.length < CURVE_MYSTERY_MIN_POINTS) {
        continue;
      }

      const latestYear =
        obs.latestYear !== null && Number.isFinite(obs.latestYear)
          ? obs.latestYear
          : validPoints[validPoints.length - 1].year;

      richCurves.push({
        indicator,
        indicatorId: indicator.id,
        source: indicator.source,
        sourceName: indicator.sourceName,
        unit: indicator.unit,
        latestValue: obs.latestValue,
        latestYear,
        minYear: validPoints[0].year,
        maxYear: validPoints[validPoints.length - 1].year,
        points: validPoints,
      });
    }

    profiles.push({
      country,
      validIndicatorCount,
      richCurves,
    });
  }

  return profiles;
}

function selectEligibleProfiles(profiles: CountryCurveProfile[]): CountryCurveProfile[] {
  const strict = profiles.filter(
    (p) =>
      p.validIndicatorCount >= CURVE_MYSTERY_MIN_INDICATORS && p.richCurves.length >= 4
  );
  if (strict.length >= CURVE_MYSTERY_DAILY_ROUNDS) {
    return strict;
  }

  const relaxed = profiles.filter(
    (p) =>
      p.validIndicatorCount >= CURVE_MYSTERY_MIN_INDICATORS && p.richCurves.length >= 3
  );
  if (relaxed.length > 0) {
    return relaxed;
  }

  // Fallback for compact synthetic test datasets
  return profiles
    .filter((p) => p.richCurves.length >= 3)
    .sort((a, b) => b.validIndicatorCount - a.validIndicatorCount);
}

function selectDistinctiveCurves(
  richCurves: CurveMysterySeries[],
  rng: PRNG
): CurveMysterySeries[] {
  const byId = new Map<string, CurveMysterySeries>(
    richCurves.map((c) => [c.indicatorId, c])
  );

  const selected: CurveMysterySeries[] = [];
  const usedIds = new Set<string>();
  const usedPillars = new Set<PillarId>();
  const targetCount = Math.min(4, richCurves.length);

  // Pick 2 anchor curves from the top 4 signature indicators for strong recognizability
  const topAnchors = PREFERRED_CURVE_INDICATOR_IDS.slice(0, 4)
    .map((id) => byId.get(id))
    .filter((c): c is CurveMysterySeries => Boolean(c));

  for (const anchor of rng.shuffle(topAnchors)) {
    if (selected.length >= Math.min(2, targetCount)) {
      break;
    }
    selected.push(anchor);
    usedIds.add(anchor.indicatorId);
    usedPillars.add(anchor.indicator.pillar);
  }

  // Fill remaining slots prioritizing preferred indicators from distinct pillars
  const remainingPreferred = rng.shuffle(
    PREFERRED_CURVE_INDICATOR_IDS.map((id) => byId.get(id)).filter(
      (c): c is CurveMysterySeries => c !== undefined && !usedIds.has(c.indicatorId)
    )
  );

  for (const candidate of remainingPreferred) {
    if (selected.length >= targetCount) break;
    if (!usedPillars.has(candidate.indicator.pillar)) {
      selected.push(candidate);
      usedIds.add(candidate.indicatorId);
      usedPillars.add(candidate.indicator.pillar);
    }
  }

  // Fill any remaining slots from preferred or other rich curves
  const fallbackPool = [
    ...remainingPreferred.filter((c) => !usedIds.has(c.indicatorId)),
    ...rng.shuffle(richCurves.filter((c) => !usedIds.has(c.indicatorId))),
  ];

  for (const candidate of fallbackPool) {
    if (selected.length >= targetCount) break;
    selected.push(candidate);
    usedIds.add(candidate.indicatorId);
  }

  return selected;
}

function buildClues(
  dataset: DatasetBundle,
  country: CountryMetadata,
  countryScore: CountryScore | undefined,
  shownCurveIds: ReadonlySet<string>,
  rng: PRNG
): CurveMysteryClue[] {
  // Clue 1: Region & Subregion
  const regionEs = REGION_LABELS_ES[country.region] ?? country.region;
  const clue1: CurveMysteryClue = {
    index: 0,
    clueNumber: 1,
    kind: 'geography',
    labelEn: 'Region & Subregion',
    labelEs: 'Región y Subregión',
    textEn: `${country.region} — ${country.subregion}`,
    textEs: `${regionEs} — ${country.subregion}`,
    region: country.region,
    subregion: country.subregion,
  };

  // Clue 2: Top pillar strength
  let bestPillarId: PillarId = 'macro';
  let bestPillarScore = 0;
  let hasPillarScore = false;

  if (countryScore) {
    const pillarEntries = Object.values(countryScore.pillars).filter(
      (p) => p.score !== null && Number.isFinite(p.score)
    );
    if (pillarEntries.length > 0) {
      pillarEntries.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      bestPillarId = pillarEntries[0].pillarId;
      bestPillarScore = Number((pillarEntries[0].score ?? 0).toFixed(1));
      hasPillarScore = true;
    }
  }

  const clue2: CurveMysteryClue = hasPillarScore
    ? {
        index: 1,
        clueNumber: 2,
        kind: 'top_pillar',
        labelEn: 'Top Atlas Pillar',
        labelEs: 'Pilar Más Fuerte',
        textEn: `${PILLAR_LABELS_EN[bestPillarId]} (${bestPillarScore.toFixed(1)}/100)`,
        textEs: `${PILLAR_LABELS_ES[bestPillarId]} (${bestPillarScore.toFixed(1)}/100)`,
        pillarId: bestPillarId,
        pillarScore: bestPillarScore,
      }
    : {
        index: 1,
        clueNumber: 2,
        kind: 'top_pillar',
        labelEn: 'Atlas Profile',
        labelEs: 'Perfil del Atlas',
        textEn: `Tracked across ${dataset.indicators.length} OneStats indicators`,
        textEs: `Monitoreado en ${dataset.indicators.length} indicadores de OneStats`,
      };

  // Clue 3: 2040 climate projection or standout non-shown stat
  const tasObs = dataset.series['cckp:tas']?.valuesByIso3[country.iso3];
  const hotDaysObs = dataset.series['cckp:hd35.ssp245']?.valuesByIso3[country.iso3];

  let clue3: CurveMysteryClue | null = null;
  const preferHotDays = rng.next() < 0.5;

  const buildHotDaysClue = (): CurveMysteryClue | null => {
    if (
      hotDaysObs &&
      hotDaysObs.latestValue !== null &&
      Number.isFinite(hotDaysObs.latestValue)
    ) {
      const days = Number(hotDaysObs.latestValue.toFixed(1));
      return {
        index: 2,
        clueNumber: 3,
        kind: 'standout_stat',
        labelEn: '2040 Climate Outlook',
        labelEs: 'Proyección Climática 2040',
        textEn: `Projected ${days.toFixed(1)} hot days (>35°C) per year by 2040`,
        textEs: `Proyección de ${days.toFixed(1)} días calurosos (>35°C) al año en 2040`,
        indicatorId: 'cckp:hd35.ssp245',
        statValue: days,
        statYear: 2040,
        statUnit: 'days',
        projection2040: days,
      };
    }
    return null;
  };

  const buildTas2040Clue = (): CurveMysteryClue | null => {
    if (
      tasObs &&
      tasObs.projection2040 !== undefined &&
      tasObs.projection2040 !== null &&
      Number.isFinite(tasObs.projection2040)
    ) {
      const proj = Number(tasObs.projection2040.toFixed(1));
      return {
        index: 2,
        clueNumber: 3,
        kind: 'standout_stat',
        labelEn: '2040 Climate Outlook',
        labelEs: 'Proyección Climática 2040',
        textEn: `Projected 2040 annual mean temperature: ${proj.toFixed(1)}°C`,
        textEs: `Temperatura media anual proyectada para 2040: ${proj.toFixed(1)}°C`,
        indicatorId: 'cckp:tas',
        statValue: proj,
        statYear: 2040,
        statUnit: '°C',
        projection2040: proj,
      };
    }
    return null;
  };

  if (preferHotDays) {
    clue3 = buildHotDaysClue() ?? buildTas2040Clue();
  } else {
    clue3 = buildTas2040Clue() ?? buildHotDaysClue();
  }

  // Fallback to a standout non-shown indicator if climate projections are absent
  if (!clue3) {
    const candidateIndicators = dataset.indicators.filter(
      (ind) => !shownCurveIds.has(ind.id)
    );
    for (const ind of rng.shuffle(candidateIndicators)) {
      const obs = dataset.series[ind.id]?.valuesByIso3[country.iso3];
      if (obs && obs.latestValue !== null && Number.isFinite(obs.latestValue)) {
        const year = obs.latestYear ?? 0;
        clue3 = {
          index: 2,
          clueNumber: 3,
          kind: 'standout_stat',
          labelEn: 'Standout Indicator',
          labelEs: 'Indicador Destacado',
          textEn: `${ind.shortTitle}: ${formatIndicatorStat(obs.latestValue, ind)}${year ? ` (${year})` : ''}`,
          textEs: `${ind.shortTitle}: ${formatIndicatorStatEs(obs.latestValue, ind)}${year ? ` (${year})` : ''}`,
          indicatorId: ind.id,
          statValue: obs.latestValue,
          statYear: year || undefined,
          statUnit: ind.unit,
        };
        break;
      }
    }
  }

  // Final guaranteed fallback
  if (!clue3) {
    clue3 = {
      index: 2,
      clueNumber: 3,
      kind: 'standout_stat',
      labelEn: 'Country Code',
      labelEs: 'Código de País',
      textEn: `Starts with "${country.name.charAt(0).toUpperCase()}" (${country.name.length} letters)`,
      textEs: `Comienza con "${country.name.charAt(0).toUpperCase()}" (${country.name.length} caracteres)`,
    };
  }

  return [clue1, clue2, clue3];
}

function buildOptions(
  dataset: DatasetBundle,
  answer: CountryMetadata,
  rng: PRNG
): CurveMysteryOption[] {
  const sortedOthers = dataset.countries
    .filter((c) => c.iso3 !== answer.iso3)
    .sort((a, b) => a.iso3.localeCompare(b.iso3));

  const sameSubregion = rng.shuffle(
    sortedOthers.filter((c) => c.subregion === answer.subregion)
  );
  const sameRegionOtherSub = rng.shuffle(
    sortedOthers.filter(
      (c) => c.region === answer.region && c.subregion !== answer.subregion
    )
  );

  const neighborPool: CountryMetadata[] = [];
  for (const neighborRegion of NEIGHBORING_REGIONS[answer.region] ?? []) {
    neighborPool.push(
      ...rng.shuffle(sortedOthers.filter((c) => c.region === neighborRegion))
    );
  }

  const distractors: CountryMetadata[] = [];
  const used = new Set<string>([answer.iso3]);

  const addFrom = (pool: CountryMetadata[], maxToAdd: number) => {
    let added = 0;
    for (const c of pool) {
      if (distractors.length >= 3 || added >= maxToAdd) {
        break;
      }
      if (!used.has(c.iso3)) {
        used.add(c.iso3);
        distractors.push(c);
        added += 1;
      }
    }
  };

  // Up to 2 distractors from same subregion, remaining from same region, then neighboring regions
  addFrom(sameSubregion, 2);
  addFrom(sameRegionOtherSub, 3);
  addFrom(sameSubregion, 3);
  addFrom(neighborPool, 3);

  const combined = [answer, ...distractors].map(toOption);
  return rng.shuffle(combined);
}

function buildRoundForProfile(
  dataset: DatasetBundle,
  profile: CountryCurveProfile,
  scoresByIso3: Map<string, CountryScore>,
  roundIndex: number,
  rng: PRNG
): CurveMysteryRound {
  const curves = selectDistinctiveCurves(profile.richCurves, rng);
  const shownIds = new Set(curves.map((c) => c.indicatorId));
  const countryScore = scoresByIso3.get(profile.country.iso3);
  const clues = buildClues(dataset, profile.country, countryScore, shownIds, rng);
  const options = buildOptions(dataset, profile.country, rng);

  return {
    roundIndex,
    roundNumber: roundIndex + 1,
    answer: toOption(profile.country),
    answerIso3: profile.country.iso3,
    curves,
    clues,
    options,
    compositeScore:
      countryScore?.compositeScore !== undefined && countryScore.compositeScore !== null
        ? Number(countryScore.compositeScore.toFixed(1))
        : null,
    globalRank: countryScore?.globalRank ?? null,
  };
}

function computeScoresByIso3(dataset: DatasetBundle): Map<string, CountryScore> {
  const config = createConfigFromPreset('balanced');
  const result = scoreDataset(dataset, config);
  return new Map(result.allCountries.map((c) => [c.iso3, c]));
}

/**
 * Generates a single Curve Mystery round from a deterministic seed.
 * Useful for endless Practice mode.
 */
export function generateCurveMysteryRound(
  dataset: DatasetBundle,
  seed: string,
  roundIndex = 0,
  excludeIso3s: readonly string[] = []
): CurveMysteryRound {
  const rng = createPRNG(seed).fork(`cm-round-${roundIndex}`);
  const profiles = buildCountryCurveProfiles(dataset);
  const eligible = selectEligibleProfiles(profiles);

  if (eligible.length === 0) {
    throw new Error(
      'Unable to generate Curve Mystery round: no countries have enough multi-year historical series.'
    );
  }

  const excluded = new Set(excludeIso3s);
  const fresh = eligible.filter((p) => !excluded.has(p.country.iso3));
  const pool = fresh.length > 0 ? fresh : eligible;
  const chosen = rng.pick(pool);
  const scoresByIso3 = computeScoresByIso3(dataset);

  return buildRoundForProfile(dataset, chosen, scoresByIso3, roundIndex, rng);
}

/**
 * Generates a deterministic Curve Mystery challenge (default 3 rounds)
 * with distinct well-covered countries and varied regions across rounds.
 */
export function generateCurveMysteryChallenge(
  dataset: DatasetBundle,
  options: CurveMysteryChallengeOptions = {}
): CurveMysteryChallenge {
  const kind: GameSessionKind = options.kind ?? 'daily';
  const roundCount = Math.max(1, options.roundCount ?? CURVE_MYSTERY_DAILY_ROUNDS);
  const dateKey =
    options.dateKey ?? (kind === 'daily' ? getTodayDateKey() : 'practice');
  const seed =
    options.seed ??
    (kind === 'daily'
      ? getDailySeed(dateKey, 'curve_mystery')
      : createPracticeSeed('curve_mystery'));

  const rootRng = createPRNG(seed);
  const profiles = buildCountryCurveProfiles(dataset);
  const eligible = selectEligibleProfiles(profiles);

  if (eligible.length === 0) {
    throw new Error(
      'Unable to generate Curve Mystery challenge: no eligible countries with sufficient multi-year series.'
    );
  }

  const scoresByIso3 = computeScoresByIso3(dataset);
  const usedIso3s = new Set<string>();
  const usedRegions = new Set<RegionId>();
  const rounds: CurveMysteryRound[] = [];

  for (let i = 0; i < roundCount; i += 1) {
    const roundRng = rootRng.fork(`round-${i}`);

    const freshRegionAndCountry = eligible.filter(
      (p) => !usedIso3s.has(p.country.iso3) && !usedRegions.has(p.country.region)
    );
    const freshCountryOnly = eligible.filter((p) => !usedIso3s.has(p.country.iso3));

    const pool =
      freshRegionAndCountry.length > 0
        ? freshRegionAndCountry
        : freshCountryOnly.length > 0
          ? freshCountryOnly
          : eligible;

    const chosen = roundRng.pick(pool);
    usedIso3s.add(chosen.country.iso3);
    usedRegions.add(chosen.country.region);

    rounds.push(buildRoundForProfile(dataset, chosen, scoresByIso3, i, roundRng));
  }

  return {
    mode: 'curve_mystery',
    kind,
    dateKey,
    seed,
    totalRounds: rounds.length,
    rounds,
  };
}

/**
 * Evaluates a Curve Mystery guess by ISO3 code (supports both multiple-choice
 * buttons and free-search ISO3 input).
 */
export function evaluateCurveMysteryGuess(
  round: CurveMysteryRound,
  guessIso3: string,
  cluesUsed = 0
): CurveMysteryEvaluation {
  const normalizedGuess = guessIso3.trim().toUpperCase();
  const isCorrect = normalizedGuess === round.answerIso3;
  const clampedClues = Math.max(0, Math.min(round.clues.length, Math.floor(cluesUsed)));
  const points = isCorrect ? Math.max(1, 4 - clampedClues) : 0;

  return {
    roundIndex: round.roundIndex,
    guessIso3: normalizedGuess,
    answerIso3: round.answerIso3,
    answerName: round.answer.name,
    isCorrect,
    cluesUsed: clampedClues,
    points,
    compositeScore: round.compositeScore,
    globalRank: round.globalRank,
  };
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Pure country search helper for free-search ISO3 guessing in Curve Mystery.
 * Matches country name, ISO3, or ISO2 prefix/substring.
 */
export function searchCountriesForGuess(
  dataset: DatasetBundle,
  query: string,
  limit = 8
): CurveMysteryOption[] {
  const normalized = normalizeSearchText(query);
  if (!normalized || limit <= 0) {
    return [];
  }

  const scored: Array<{ country: CountryMetadata; priority: number }> = [];

  for (const country of dataset.countries) {
    const nameNorm = normalizeSearchText(country.name);
    const iso3Norm = country.iso3.toLowerCase();
    const iso2Norm = country.iso2.toLowerCase();

    if (iso3Norm === normalized || iso2Norm === normalized || nameNorm === normalized) {
      scored.push({ country, priority: 0 });
    } else if (nameNorm.startsWith(normalized) || iso3Norm.startsWith(normalized)) {
      scored.push({ country, priority: 1 });
    } else if (nameNorm.includes(normalized)) {
      scored.push({ country, priority: 2 });
    }
  }

  scored.sort(
    (a, b) => a.priority - b.priority || a.country.name.localeCompare(b.country.name)
  );

  return scored.slice(0, limit).map((entry) => toOption(entry.country));
}
