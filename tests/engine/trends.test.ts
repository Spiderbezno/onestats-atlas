import { describe, expect, it } from 'vitest';
import { computeClimateDelta2040, computeTrend } from '../../src/engine';

describe('trends & climate projection delta', () => {
  it('computes 10-year OLS slope, delta, and percentChange for higher_is_better', () => {
    const series = [
      { year: 2000, value: 10 }, // outside 10-year window from 2024
      { year: 2014, value: 20 },
      { year: 2019, value: 30 },
      { year: 2024, value: 40 },
    ];
    const trend = computeTrend(series, 'higher_is_better', undefined, 10);
    expect(trend).not.toBeNull();
    expect(trend!.startYear).toBe(2014);
    expect(trend!.endYear).toBe(2024);
    expect(trend!.delta).toBeCloseTo(20, 5);
    expect(trend!.percentChange).toBeCloseTo(100, 5);
    expect(trend!.slopePerYear).toBeCloseTo(2.0, 5);
    expect(trend!.directionStatus).toBe('improving');
    expect(trend!.pointCount).toBe(3);
  });

  it('classifies decreasing lower_is_better series as improving', () => {
    const series = [
      { year: 2016, value: 12 },
      { year: 2020, value: 8 },
      { year: 2024, value: 4 },
    ];
    const trend = computeTrend(series, 'lower_is_better');
    expect(trend).not.toBeNull();
    expect(trend!.delta).toBeCloseTo(-8, 5);
    expect(trend!.slopePerYear).toBeCloseTo(-1, 5);
    expect(trend!.directionStatus).toBe('improving');
  });

  it('classifies target_range trends by movement toward or away from target window', () => {
    const target = { min: 1.5, max: 3.0, ideal: 2.0 };
    const improvingSeries = [
      { year: 2018, value: 8.0 },
      { year: 2024, value: 2.5 },
    ];
    const worseningSeries = [
      { year: 2018, value: 2.0 },
      { year: 2024, value: 9.5 },
    ];
    const stableSeries = [
      { year: 2018, value: 1.8 },
      { year: 2024, value: 2.6 },
    ];

    expect(computeTrend(improvingSeries, 'target_range', target)?.directionStatus).toBe('improving');
    expect(computeTrend(worseningSeries, 'target_range', target)?.directionStatus).toBe('worsening');
    expect(computeTrend(stableSeries, 'target_range', target)?.directionStatus).toBe('stable');
  });

  it('returns null when fewer than 2 valid points exist', () => {
    expect(computeTrend([], 'higher_is_better')).toBeNull();
    expect(computeTrend([{ year: 2024, value: 50 }], 'higher_is_better')).toBeNull();
  });

  it('computes 2040 climate projection delta accurately', () => {
    const delta = computeClimateDelta2040({
      latestValue: 18.0,
      latestYear: 2023,
      series: [{ year: 2023, value: 18.0 }],
      projection2040: 19.8,
    });
    expect(delta).not.toBeNull();
    expect(delta!.delta).toBeCloseTo(1.8, 5);
    expect(delta!.percentChange).toBeCloseTo(10.0, 5);
    expect(delta!.baselineYear).toBe(2023);
    expect(delta!.projection2040).toBe(19.8);
  });

  it('returns null climate delta when projection2040 or latestValue is missing', () => {
    expect(
      computeClimateDelta2040({
        latestValue: 18.0,
        latestYear: 2023,
        series: [],
        projection2040: null,
      })
    ).toBeNull();
    expect(computeClimateDelta2040(undefined)).toBeNull();
  });
});
