import { describe, expect, it } from 'vitest';
import type { IndicatorDefinition } from '../../src/data/types';
import {
  computeDistribution,
  computePercentilesFromScores,
  normalizeValue,
  quantileSorted,
  resolveTargetRange,
} from '../../src/engine';

const makeIndicator = (
  overrides: Partial<IndicatorDefinition>
): IndicatorDefinition => ({
  id: 'test:ind',
  title: 'Test Indicator',
  shortTitle: 'Test',
  pillar: 'macro',
  source: 'wb',
  sourceName: 'World Bank',
  unit: '%',
  format: 'percent',
  decimals: 1,
  direction: 'higher_is_better',
  description: 'Test',
  defaultWeight: 1,
  ...overrides,
});

describe('normalize & distribution', () => {
  it('computes exact linear-interpolated quantiles', () => {
    const sorted = [10, 20, 30, 40, 50];
    expect(quantileSorted(sorted, 0)).toBe(10);
    expect(quantileSorted(sorted, 0.25)).toBe(20);
    expect(quantileSorted(sorted, 0.5)).toBe(30);
    expect(quantileSorted(sorted, 0.75)).toBe(40);
    expect(quantileSorted(sorted, 1)).toBe(50);
  });

  it('winsorizes extreme outliers (e.g. 200% inflation) so normal countries keep wide spread', () => {
    const inflationValues = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 8.0, 200.0];
    const dist = computeDistribution('imf:PCPIPCH', inflationValues);
    expect(dist).not.toBeNull();
    // Tukey upper fence should be well below 200
    expect(dist!.upperBound).toBeLessThan(20);

    const indicator = makeIndicator({ direction: 'lower_is_better' });
    const scoreLow = normalizeValue(2.0, dist, indicator)!;
    const scoreMid = normalizeValue(6.0, dist, indicator)!;
    const scoreOutlier = normalizeValue(200.0, dist, indicator)!;

    // Without winsorization, 2% vs 6% would only differ by ~2 points out of 100.
    // With winsorization, they should be cleanly separated (> 25 points apart).
    expect(scoreLow - scoreMid).toBeGreaterThan(25);
    expect(scoreOutlier).toBe(0);
  });

  it('supports higher_is_better and lower_is_better inversely', () => {
    const values = [10, 20, 30, 40, 50];
    const dist = computeDistribution('test:linear', values);
    const higher = makeIndicator({ direction: 'higher_is_better' });
    const lower = makeIndicator({ direction: 'lower_is_better' });

    expect(normalizeValue(10, dist, higher)).toBeCloseTo(0, 5);
    expect(normalizeValue(30, dist, higher)).toBeCloseTo(50, 5);
    expect(normalizeValue(50, dist, higher)).toBeCloseTo(100, 5);

    expect(normalizeValue(10, dist, lower)).toBeCloseTo(100, 5);
    expect(normalizeValue(30, dist, lower)).toBeCloseTo(50, 5);
    expect(normalizeValue(50, dist, lower)).toBeCloseTo(0, 5);
  });

  it('scores target_range indicators (moderate inflation 1.5-3.0%) with peak 100 inside window', () => {
    const inflation = makeIndicator({
      direction: 'target_range',
      targetRange: { min: 1.5, max: 3.0, ideal: 2.0, falloffMin: -2.0, falloffMax: 15.0 },
    });
    const dist = computeDistribution('imf:PCPIPCH', [0, 1.5, 2.0, 3.0, 9.0, 200]);

    expect(normalizeValue(1.5, dist, inflation)).toBe(100);
    expect(normalizeValue(2.2, dist, inflation)).toBe(100);
    expect(normalizeValue(3.0, dist, inflation)).toBe(100);

    // 9% is halfway between 3% and 15% => 50
    expect(normalizeValue(9.0, dist, inflation)).toBeCloseTo(50, 5);
    // Extreme hyperinflation clips to 0
    expect(normalizeValue(200, dist, inflation)).toBe(0);
    // Severe deflation below -2% clips to 0
    expect(normalizeValue(-5, dist, inflation)).toBe(0);
    // Mildly below target (0%) scores between 0 and 100
    const zeroScore = normalizeValue(0, dist, inflation)!;
    expect(zeroScore).toBeGreaterThan(50);
    expect(zeroScore).toBeLessThan(70);
  });

  it('dynamically shifts target_range for isClimateTemp indicators based on idealTemp', () => {
    const tempInd = makeIndicator({
      id: 'cckp:tas',
      pillar: 'climate',
      direction: 'target_range',
      isClimateTemp: true,
      targetRange: { min: 16, max: 22, ideal: 19, falloffMin: -5, falloffMax: 35 },
    });
    const dist = computeDistribution('cckp:tas', [-5, 5, 12, 18, 20, 22, 28, 32]);

    const resolved20 = resolveTargetRange(tempInd, 20, 2);
    expect(resolved20?.min).toBe(18);
    expect(resolved20?.max).toBe(22);

    // At idealTemp = 20, 20°C scores 100 while 10°C scores lower
    expect(normalizeValue(20, dist, tempInd, 20, 2)).toBe(100);
    expect(normalizeValue(10, dist, tempInd, 20, 2)!).toBeLessThan(80);

    // Shifting user preference to idealTemp = 10°C makes 10°C score 100 and 20°C score lower
    expect(normalizeValue(10, dist, tempInd, 10, 2)).toBe(100);
    expect(normalizeValue(20, dist, tempInd, 10, 2)!).toBeLessThan(80);
  });

  it('returns null for missing or non-finite values and never coerces to 0', () => {
    const dist = computeDistribution('test:ind', [10, 20, 30, 40]);
    const ind = makeIndicator({});
    expect(normalizeValue(null, dist, ind)).toBeNull();
    expect(normalizeValue(undefined, dist, ind)).toBeNull();
    expect(normalizeValue(Number.NaN, dist, ind)).toBeNull();
    expect(normalizeValue(Number.POSITIVE_INFINITY, dist, ind)).toBeNull();
  });

  it('handles zero-IQR distributions gracefully (e.g. electricity access mostly 100%)', () => {
    const mostly100 = [30, 50, 100, 100, 100, 100, 100, 100, 100, 100];
    const dist = computeDistribution('wb:EG.ELC.ACCS.ZS', mostly100);
    expect(dist).not.toBeNull();
    expect(dist!.iqr).toBe(0);
    expect(dist!.upperBound).toBeGreaterThan(dist!.lowerBound);

    const ind = makeIndicator({ direction: 'higher_is_better' });
    expect(normalizeValue(100, dist, ind)).toBe(100);
    expect(normalizeValue(30, dist, ind)).toBe(0);
    expect(normalizeValue(65, dist, ind)!).toBeGreaterThan(20);
  });

  it('returns neutral 50 when all countries have identical values', () => {
    const dist = computeDistribution('test:flat', [42, 42, 42, 42]);
    const ind = makeIndicator({ direction: 'higher_is_better' });
    expect(normalizeValue(42, dist, ind)).toBe(50);
  });

  it('computes fair midpoint percentiles with ties and ignores nulls', () => {
    const percentiles = computePercentilesFromScores({
      AAA: 10,
      BBB: 50,
      CCC: 50,
      DDD: 90,
      EEE: null,
    });
    expect(percentiles.AAA).toBeCloseTo(12.5, 5);
    expect(percentiles.BBB).toBeCloseTo(50, 5);
    expect(percentiles.CCC).toBeCloseTo(50, 5);
    expect(percentiles.DDD).toBeCloseTo(87.5, 5);
    expect(percentiles.EEE).toBeNull();
  });
});
