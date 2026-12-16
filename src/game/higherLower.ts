import type {
  CountryMetadata,
  DatasetBundle,
  IndicatorDefinition,
  PillarId,
} from '../data/types';
import { createPracticeSeed, getDailySeed, getTodayDateKey } from './daily';
import { createPRNG, type PRNG } from './prng';
import type {
  GameSessionKind,
  HigherLowerChallenge,
  HigherLowerChoice,
  HigherLowerCountry,
  HigherLowerEvaluation,
  HigherLowerRound,
} from './types';

export const HIGHER_LOWER_DAILY_ROUNDS = 5;

export interface HigherLowerChallengeOptions {
  /** YYYY-MM-DD date key for daily mode (defaults to today's local date). */
  dateKey?: string;
  /** Explicit seed override (useful for practice mode or deterministic tests). */
  seed?: string;
  /** Session kind: 'daily' or 'practice' (defaults to 'daily'). */
  kind?: GameSessionKind;
  /** Number of rounds to generate (defaults to 5). */
  roundCount?: number;
}

export interface HigherLowerRoundExclude {
  indicatorIds?: readonly string[];
  countryIso3s?: readonly string[];
}

interface CountryObservation {
  country: CountryMetadata;
  value: number;
  year: number;
}

interface PairCandidate {
  first: CountryObservation;
  second: CountryObservation;
  relativeDiff: number;
}

function getMinAbsDiff(indicator: IndicatorDefinition): number {
  switch (indicator.format) {
    case 'currency':
      return 500;
    case 'temperature':
      return 1.5;
    case 'years':
      return 1.2;
    case 'days':
      return 3;
    case 'percent':
      return 1.5;
    default:
      return 0.5;
  }
}

function computeRelativeDiff(a: number, b: number): number {
  const denom = Math.max(Math.abs(a), Math.abs(b));
  if (denom === 0) {
    return 0;
  }
  return Math.abs(a - b) / denom;
}

function collectIndicatorObservations(
  dataset: DatasetBundle,
  indicator: IndicatorDefinition,
  countriesByIso3: Map<string, CountryMetadata>
): CountryObservation[] {
  const series = dataset.series[indicator.id];
  if (!series) {
    return [];
  }

  const observations: CountryObservation[] = [];
  const sortedIso3s = Array.from(countriesByIso3.keys()).sort();

  for (const iso3 of sortedIso3s) {
    const raw = series.valuesByIso3[iso3];
    if (!raw || raw.latestValue === null || !Number.isFinite(raw.latestValue)) {
      continue;
    }

    let year = raw.latestYear;
    if (year === null || !Number.isFinite(year)) {
      const lastPoint = raw.series[raw.series.length - 1];
      year = lastPoint && Number.isFinite(lastPoint.year) ? lastPoint.year : null;
    }
    if (year === null) {
      continue;
    }

    const country = countriesByIso3.get(iso3);
    if (!country) {
      continue;
    }

    observations.push({
      country,
      value: raw.latestValue,
      year,
    });
  }

  return observations;
}

function findQualityPair(
  observations: CountryObservation[],
  indicator: IndicatorDefinition,
  usedCountries: ReadonlySet<string>,
  rng: PRNG
): PairCandidate | null {
  if (observations.length < 2) {
    return null;
  }

  const minAbs = getMinAbsDiff(indicator);
  const shuffled = rng.shuffle(observations);
  const unused = shuffled.filter((obs) => !usedCountries.has(obs.country.iso3));

  const tryTier = (
    pool: CountryObservation[],
    minRel: number,
    maxRel: number,
    minAbsRequired: number
  ): PairCandidate | null => {
    if (pool.length < 2) {
      return null;
    }
    const maxOuter = Math.min(pool.length, 48);
    for (let i = 0; i < maxOuter; i += 1) {
      const first = pool[i];
      const maxInner = Math.min(pool.length, i + 40);
      for (let j = i + 1; j < maxInner; j += 1) {
        const second = pool[j];
        if (first.value === second.value) {
          continue;
        }
        const absDiff = Math.abs(first.value - second.value);
        if (absDiff < minAbsRequired) {
          continue;
        }
        const relDiff = computeRelativeDiff(first.value, second.value);
        if (relDiff >= minRel && relDiff <= maxRel) {
          return { first, second, relativeDiff: relDiff };
        }
      }
    }
    return null;
  };

  // Tier 1: Ideal engaging band (8%–85% relative diff), fresh countries
  const tier1 = tryTier(unused, 0.08, 0.85, minAbs);
  if (tier1) return tier1;

  // Tier 2: Slightly wider band (5%–92%), fresh countries
  const tier2 = tryTier(unused, 0.05, 0.92, minAbs * 0.5);
  if (tier2) return tier2;

  // Tier 3: Ideal band allowing previously used countries (for small datasets)
  const tier3 = tryTier(shuffled, 0.08, 0.85, minAbs);
  if (tier3) return tier3;

  // Tier 4: Any meaningful difference (>= 2% relative diff)
  const tier4 = tryTier(unused, 0.02, 1.0, 0) ?? tryTier(shuffled, 0.02, 1.0, 0);
  if (tier4) return tier4;

  // Tier 5: Any strictly distinct values
  return tryTier(shuffled, 0, 1.0, 0);
}

function toHigherLowerCountry(obs: CountryObservation): HigherLowerCountry {
  return {
    iso3: obs.country.iso3,
    iso2: obs.country.iso2,
    name: obs.country.name,
    region: obs.country.region,
    subregion: obs.country.subregion,
    value: obs.value,
    year: obs.year,
  };
}

function buildRoundFromCandidate(
  indicator: IndicatorDefinition,
  candidate: PairCandidate,
  roundIndex: number,
  rng: PRNG
): HigherLowerRound {
  const swap = rng.next() < 0.5;
  const obsA = swap ? candidate.second : candidate.first;
  const obsB = swap ? candidate.first : candidate.second;

  const countryA = toHigherLowerCountry(obsA);
  const countryB = toHigherLowerCountry(obsB);
  const winner: HigherLowerChoice = countryA.value > countryB.value ? 'A' : 'B';

  return {
    roundIndex,
    roundNumber: roundIndex + 1,
    indicator,
    indicatorId: indicator.id,
    source: indicator.source,
    sourceName: indicator.sourceName,
    unit: indicator.unit,
    countryA,
    countryB,
    winner,
    relativeDiff: Number(candidate.relativeDiff.toFixed(4)),
  };
}

/**
 * Generates a single Higher / Lower round from a deterministic seed.
 * Useful for endless Practice mode or custom single-round flows.
 */
export function generateHigherLowerRound(
  dataset: DatasetBundle,
  seed: string,
  roundIndex = 0,
  exclude?: HigherLowerRoundExclude
): HigherLowerRound {
  const rng = createPRNG(seed).fork(`hl-round-${roundIndex}`);
  const countriesByIso3 = new Map<string, CountryMetadata>(
    dataset.countries.map((c) => [c.iso3, c])
  );

  const excludedIndicators = new Set(exclude?.indicatorIds ?? []);
  const excludedCountries = new Set(exclude?.countryIso3s ?? []);

  const sortedIndicators = dataset.indicators
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));

  const preferredIndicators = rng.shuffle(
    sortedIndicators.filter((ind) => !excludedIndicators.has(ind.id))
  );
  const fallbackIndicators = rng.shuffle(
    sortedIndicators.filter((ind) => excludedIndicators.has(ind.id))
  );

  const orderedIndicators = [...preferredIndicators, ...fallbackIndicators];

  for (const indicator of orderedIndicators) {
    const observations = collectIndicatorObservations(dataset, indicator, countriesByIso3);
    const pair = findQualityPair(observations, indicator, excludedCountries, rng);
    if (pair) {
      return buildRoundFromCandidate(indicator, pair, roundIndex, rng);
    }
  }

  throw new Error(
    'Unable to generate Higher / Lower round: dataset lacks indicators with at least two distinct non-null country values.'
  );
}

/**
 * Generates a deterministic Higher / Lower challenge (default 5 rounds)
 * with varied indicators, varied pillars, and distinct countries across rounds.
 */
export function generateHigherLowerChallenge(
  dataset: DatasetBundle,
  options: HigherLowerChallengeOptions = {}
): HigherLowerChallenge {
  const kind: GameSessionKind = options.kind ?? 'daily';
  const roundCount = Math.max(1, options.roundCount ?? HIGHER_LOWER_DAILY_ROUNDS);
  const dateKey =
    options.dateKey ?? (kind === 'daily' ? getTodayDateKey() : 'practice');
  const seed =
    options.seed ??
    (kind === 'daily'
      ? getDailySeed(dateKey, 'higher_lower')
      : createPracticeSeed('higher_lower'));

  const rootRng = createPRNG(seed);
  const countriesByIso3 = new Map<string, CountryMetadata>(
    dataset.countries.map((c) => [c.iso3, c])
  );

  // Pre-collect valid observations per indicator in deterministic order
  const indicatorPool = dataset.indicators
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((indicator) => ({
      indicator,
      observations: collectIndicatorObservations(dataset, indicator, countriesByIso3),
    }))
    .filter((entry) => {
      if (entry.observations.length < 2) {
        return false;
      }
      const firstVal = entry.observations[0].value;
      return entry.observations.some((obs) => obs.value !== firstVal);
    });

  if (indicatorPool.length === 0) {
    throw new Error(
      'Unable to generate Higher / Lower challenge: no eligible indicators with distinct non-null values.'
    );
  }

  const usedIndicatorIds = new Set<string>();
  const usedPillars = new Set<PillarId>();
  const usedCountries = new Set<string>();
  const rounds: HigherLowerRound[] = [];

  for (let i = 0; i < roundCount; i += 1) {
    const roundRng = rootRng.fork(`round-${i}`);

    // Prioritize unused pillars & unused indicators for maximum variety
    const freshPillarAndIndicator = indicatorPool.filter(
      (entry) =>
        !usedIndicatorIds.has(entry.indicator.id) &&
        !usedPillars.has(entry.indicator.pillar)
    );
    const freshIndicatorOnly = indicatorPool.filter(
      (entry) =>
        !usedIndicatorIds.has(entry.indicator.id) &&
        usedPillars.has(entry.indicator.pillar)
    );
    const reusedIndicators = indicatorPool.filter((entry) =>
      usedIndicatorIds.has(entry.indicator.id)
    );

    const candidateOrder = [
      ...roundRng.shuffle(freshPillarAndIndicator),
      ...roundRng.shuffle(freshIndicatorOnly),
      ...roundRng.shuffle(reusedIndicators),
    ];

    let chosenRound: HigherLowerRound | null = null;
    for (const entry of candidateOrder) {
      const pair = findQualityPair(
        entry.observations,
        entry.indicator,
        usedCountries,
        roundRng
      );
      if (pair) {
        chosenRound = buildRoundFromCandidate(entry.indicator, pair, i, roundRng);
        usedIndicatorIds.add(entry.indicator.id);
        usedPillars.add(entry.indicator.pillar);
        usedCountries.add(chosenRound.countryA.iso3);
        usedCountries.add(chosenRound.countryB.iso3);
        break;
      }
    }

    if (!chosenRound) {
      throw new Error(`Unable to generate Higher / Lower round ${i + 1}.`);
    }

    rounds.push(chosenRound);
  }

  return {
    mode: 'higher_lower',
    kind,
    dateKey,
    seed,
    totalRounds: rounds.length,
    rounds,
  };
}

/**
 * Pure evaluation helper for a Higher / Lower guess.
 * Returns correctness, exact values, years, source prefix, and unit.
 */
export function evaluateHigherLowerGuess(
  round: HigherLowerRound,
  guess: HigherLowerChoice
): HigherLowerEvaluation {
  const isCorrect = guess === round.winner;
  const difference = Math.abs(round.countryA.value - round.countryB.value);
  const larger = Math.max(round.countryA.value, round.countryB.value);
  const smaller = Math.min(round.countryA.value, round.countryB.value);
  const ratio =
    smaller > 0 && larger > 0 ? Number((larger / smaller).toFixed(2)) : null;

  return {
    roundIndex: round.roundIndex,
    guess,
    winner: round.winner,
    isCorrect,
    indicatorId: round.indicatorId,
    source: round.source,
    sourceName: round.sourceName,
    unit: round.unit,
    countryA: round.countryA,
    countryB: round.countryB,
    difference,
    ratio,
  };
}
