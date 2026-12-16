import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DatasetBundle } from '../../src/data/types';
import {
  CURVE_MYSTERY_DAILY_ROUNDS,
  CURVE_MYSTERY_MIN_INDICATORS,
  CURVE_MYSTERY_MIN_POINTS,
  evaluateCurveMysteryGuess,
  evaluateHigherLowerGuess,
  generateCurveMysteryChallenge,
  generateCurveMysteryRound,
  generateHigherLowerChallenge,
  generateHigherLowerRound,
  HIGHER_LOWER_DAILY_ROUNDS,
  searchCountriesForGuess,
} from '../../src/game';

const SNAPSHOT_PATH = path.resolve(
  process.cwd(),
  'public/data/onestats-snapshot.json'
);
const snapshot: DatasetBundle = JSON.parse(
  fs.readFileSync(SNAPSHOT_PATH, 'utf8')
) as DatasetBundle;

function dateKeyForDayOffset(baseDay: number): string {
  const date = new Date(Date.UTC(2026, 10, 1 + baseDay));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('Higher / Lower engine against live OneStats snapshot', () => {
  it('is 100% deterministic for a given dateKey and differs across dates', () => {
    const run1 = generateHigherLowerChallenge(snapshot, { dateKey: '2026-12-16' });
    const run2 = generateHigherLowerChallenge(snapshot, { dateKey: '2026-12-16' });
    const nextDay = generateHigherLowerChallenge(snapshot, { dateKey: '2026-12-17' });

    expect(run1).toEqual(run2);
    expect(run1.rounds.length).toBe(HIGHER_LOWER_DAILY_ROUNDS);
    expect(run1.rounds.map((r) => `${r.indicatorId}:${r.countryA.iso3}:${r.countryB.iso3}`)).not.toEqual(
      nextDay.rounds.map((r) => `${r.indicatorId}:${r.countryA.iso3}:${r.countryB.iso3}`)
    );
  });

  it('produces zero null values, distinct countries, varied indicators, and meaningful differences across 30 days', () => {
    for (let day = 0; day < 30; day += 1) {
      const dateKey = dateKeyForDayOffset(day);
      const challenge = generateHigherLowerChallenge(snapshot, { dateKey });
      expect(challenge.rounds).toHaveLength(5);

      const usedIndicators = new Set<string>();
      const usedCountries = new Set<string>();

      for (const round of challenge.rounds) {
        expect(round.countryA.value).not.toBeNull();
        expect(round.countryB.value).not.toBeNull();
        expect(Number.isFinite(round.countryA.value)).toBe(true);
        expect(Number.isFinite(round.countryB.value)).toBe(true);
        expect(Number.isFinite(round.countryA.year)).toBe(true);
        expect(Number.isFinite(round.countryB.year)).toBe(true);
        expect(round.countryA.iso3).not.toBe(round.countryB.iso3);
        expect(round.countryA.value).not.toBe(round.countryB.value);
        expect(round.relativeDiff).toBeGreaterThanOrEqual(0.05);

        const expectedWinner = round.countryA.value > round.countryB.value ? 'A' : 'B';
        expect(round.winner).toBe(expectedWinner);

        usedIndicators.add(round.indicatorId);
        usedCountries.add(round.countryA.iso3);
        usedCountries.add(round.countryB.iso3);
      }

      expect(usedIndicators.size).toBe(5);
      expect(usedCountries.size).toBe(10);
    }
  });

  it('evaluates guesses accurately and generates practice rounds respecting exclusions', () => {
    const challenge = generateHigherLowerChallenge(snapshot, { dateKey: '2026-12-16' });
    const round = challenge.rounds[0];

    const winEval = evaluateHigherLowerGuess(round, round.winner);
    const loseChoice = round.winner === 'A' ? 'B' : 'A';
    const loseEval = evaluateHigherLowerGuess(round, loseChoice);

    expect(winEval.isCorrect).toBe(true);
    expect(loseEval.isCorrect).toBe(false);
    expect(winEval.source).toBe(round.indicator.source);
    expect(winEval.unit).toBe(round.indicator.unit);
    expect(winEval.difference).toBeCloseTo(
      Math.abs(round.countryA.value - round.countryB.value),
      6
    );

    const practiceRound = generateHigherLowerRound(
      snapshot,
      'practice-seed-1',
      0,
      {
        indicatorIds: [round.indicatorId],
        countryIso3s: [round.countryA.iso3, round.countryB.iso3],
      }
    );
    expect(practiceRound.indicatorId).not.toBe(round.indicatorId);
    expect(practiceRound.countryA.iso3).not.toBe(round.countryA.iso3);
    expect(practiceRound.countryB.iso3).not.toBe(round.countryB.iso3);
  });
});

describe('Curve Mystery engine against live OneStats snapshot', () => {
  it('is 100% deterministic for a given dateKey and differs across dates', () => {
    const run1 = generateCurveMysteryChallenge(snapshot, { dateKey: '2026-12-16' });
    const run2 = generateCurveMysteryChallenge(snapshot, { dateKey: '2026-12-16' });
    const nextDay = generateCurveMysteryChallenge(snapshot, { dateKey: '2026-12-17' });

    expect(run1).toEqual(run2);
    expect(run1.rounds).toHaveLength(CURVE_MYSTERY_DAILY_ROUNDS);
    expect(run1.rounds.map((r) => r.answerIso3)).not.toEqual(
      nextDay.rounds.map((r) => r.answerIso3)
    );
  });

  it('generates well-covered countries, 3–4 rich curves, 3 bilingual clues, and 4 unique options across 20 days', () => {
    for (let day = 0; day < 20; day += 1) {
      const dateKey = dateKeyForDayOffset(day);
      const challenge = generateCurveMysteryChallenge(snapshot, { dateKey });
      expect(challenge.rounds).toHaveLength(3);

      const seenAnswers = new Set<string>();

      for (const round of challenge.rounds) {
        expect(seenAnswers.has(round.answerIso3)).toBe(false);
        seenAnswers.add(round.answerIso3);

        // Verify mystery country has >= 14 valid indicators in snapshot
        let validIndicatorCount = 0;
        for (const ind of snapshot.indicators) {
          const obs = snapshot.series[ind.id]?.valuesByIso3[round.answerIso3];
          if (obs && obs.latestValue !== null && Number.isFinite(obs.latestValue)) {
            validIndicatorCount += 1;
          }
        }
        expect(validIndicatorCount).toBeGreaterThanOrEqual(CURVE_MYSTERY_MIN_INDICATORS);

        // 3 to 4 historical curves with >= 5 sorted finite points
        expect(round.curves.length).toBeGreaterThanOrEqual(3);
        expect(round.curves.length).toBeLessThanOrEqual(4);
        for (const curve of round.curves) {
          expect(Number.isFinite(curve.latestValue)).toBe(true);
          expect(Number.isFinite(curve.latestYear)).toBe(true);
          expect(curve.points.length).toBeGreaterThanOrEqual(CURVE_MYSTERY_MIN_POINTS);
          for (let i = 1; i < curve.points.length; i += 1) {
            expect(curve.points[i].year).toBeGreaterThanOrEqual(curve.points[i - 1].year);
            expect(Number.isFinite(curve.points[i].value)).toBe(true);
          }
        }

        // 3 progressive clues with non-empty EN & ES text
        expect(round.clues).toHaveLength(3);
        expect(round.clues.map((c) => c.kind)).toEqual([
          'geography',
          'top_pillar',
          'standout_stat',
        ]);
        for (const clue of round.clues) {
          expect(clue.textEn.length).toBeGreaterThan(3);
          expect(clue.textEs.length).toBeGreaterThan(3);
        }

        // 4 unique options including the answer
        expect(round.options).toHaveLength(4);
        const optionIso3s = new Set(round.options.map((o) => o.iso3));
        expect(optionIso3s.size).toBe(4);
        expect(optionIso3s.has(round.answerIso3)).toBe(true);
      }
    }
  });

  it('supports multiple-choice and free-search ISO3 guessing cleanly', () => {
    const challenge = generateCurveMysteryChallenge(snapshot, { dateKey: '2026-12-16' });
    const round = challenge.rounds[0];

    // Lowercase + whitespace ISO3 guess (free-search)
    const correctEval = evaluateCurveMysteryGuess(
      round,
      `  ${round.answerIso3.toLowerCase()}  `,
      1
    );
    expect(correctEval.isCorrect).toBe(true);
    expect(correctEval.points).toBe(3);

    const wrongOption = round.options.find((o) => o.iso3 !== round.answerIso3)!;
    const wrongEval = evaluateCurveMysteryGuess(round, wrongOption.iso3, 2);
    expect(wrongEval.isCorrect).toBe(false);
    expect(wrongEval.points).toBe(0);

    // Search helper finds countries by name and ISO3
    const byName = searchCountriesForGuess(snapshot, 'portugal');
    expect(byName.some((c) => c.iso3 === 'PRT')).toBe(true);

    const byIso3 = searchCountriesForGuess(snapshot, 'JPN');
    expect(byIso3[0]?.iso3).toBe('JPN');

    // Practice round respects exclusion
    const practiceRound = generateCurveMysteryRound(
      snapshot,
      'practice-cm-1',
      0,
      [round.answerIso3]
    );
    expect(practiceRound.answerIso3).not.toBe(round.answerIso3);
  });
});
