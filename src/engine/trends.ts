import type {
  CountryIndicatorValue,
  ScoringDirection,
  TargetRange,
  TimeSeriesPoint,
} from '../data/types';
import type {
  ClimateProjectionDelta,
  TrendAnalysis,
  TrendDirectionStatus,
} from './types';

function distanceToTargetRange(value: number, target: TargetRange): number {
  if (value >= target.min && value <= target.max) return 0;
  if (value < target.min) return target.min - value;
  return value - target.max;
}

function classifyTrendDirection(
  delta: number,
  percentChange: number | null,
  slopePerYear: number,
  startValue: number,
  endValue: number,
  direction: ScoringDirection,
  targetRange?: TargetRange
): TrendDirectionStatus {
  const EPSILON = 1e-6;
  if (Math.abs(delta) < EPSILON) return 'stable';

  if (direction === 'target_range' && targetRange) {
    const startDist = distanceToTargetRange(startValue, targetRange);
    const endDist = distanceToTargetRange(endValue, targetRange);
    if (Math.abs(endDist - startDist) < 0.05) return 'stable';
    return endDist < startDist ? 'improving' : 'worsening';
  }

  if (percentChange !== null && Math.abs(percentChange) < 1.0) {
    return 'stable';
  }

  if (direction === 'higher_is_better') {
    return slopePerYear > 0 ? 'improving' : slopePerYear < 0 ? 'worsening' : 'stable';
  }

  if (direction === 'lower_is_better') {
    return slopePerYear < 0 ? 'improving' : slopePerYear > 0 ? 'worsening' : 'stable';
  }

  return 'stable';
}

/**
 * Computes a 5-to-10 year historical trend (delta, percent change, OLS slope/year,
 * and semantic direction status) from a country's time series.
 *
 * Uses observations within [latestYear - windowYears, latestYear] (default 10 years).
 * If fewer than 2 points exist in that window, falls back to the latest 2 points.
 */
export function computeTrend(
  series: readonly TimeSeriesPoint[],
  direction: ScoringDirection,
  targetRange?: TargetRange,
  windowYears = 10
): TrendAnalysis | null {
  const valid = series
    .filter((pt) => Number.isFinite(pt.year) && Number.isFinite(pt.value))
    .sort((a, b) => a.year - b.year);

  if (valid.length < 2) return null;

  const latestYear = valid[valid.length - 1].year;
  const minYear = latestYear - Math.max(1, windowYears);

  let windowPoints = valid.filter((pt) => pt.year >= minYear && pt.year <= latestYear);
  if (windowPoints.length < 2) {
    windowPoints = valid.slice(-2);
  }

  const start = windowPoints[0];
  const end = windowPoints[windowPoints.length - 1];
  if (end.year === start.year) return null;

  const delta = end.value - start.value;
  const percentChange =
    start.value !== 0 ? (delta / Math.abs(start.value)) * 100 : null;

  // Ordinary least squares slope over windowPoints
  const n = windowPoints.length;
  let sumX = 0;
  let sumY = 0;
  for (const pt of windowPoints) {
    sumX += pt.year;
    sumY += pt.value;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let denominator = 0;
  for (const pt of windowPoints) {
    const dx = pt.year - meanX;
    numerator += dx * (pt.value - meanY);
    denominator += dx * dx;
  }

  const slopePerYear = denominator > 0 ? numerator / denominator : delta / (end.year - start.year);

  const directionStatus = classifyTrendDirection(
    delta,
    percentChange,
    slopePerYear,
    start.value,
    end.value,
    direction,
    targetRange
  );

  return {
    delta,
    percentChange,
    slopePerYear,
    startYear: start.year,
    endYear: end.year,
    startValue: start.value,
    endValue: end.value,
    pointCount: n,
    directionStatus,
  };
}

/**
 * Computes the 2040 climate projection delta when both a baseline latestValue
 * and a projection2040 value are present.
 */
export function computeClimateDelta2040(
  observation: CountryIndicatorValue | undefined
): ClimateProjectionDelta | null {
  if (!observation) return null;
  const { latestValue, latestYear, projection2040 } = observation;

  if (
    latestValue === null ||
    latestYear === null ||
    projection2040 === null ||
    projection2040 === undefined ||
    !Number.isFinite(latestValue) ||
    !Number.isFinite(projection2040)
  ) {
    return null;
  }

  const delta = projection2040 - latestValue;
  const percentChange =
    latestValue !== 0 ? (delta / Math.abs(latestValue)) * 100 : null;

  return {
    baselineValue: latestValue,
    baselineYear: latestYear,
    projection2040,
    delta,
    percentChange,
  };
}
