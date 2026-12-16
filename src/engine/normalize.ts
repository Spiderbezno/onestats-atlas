import type { IndicatorDefinition, TargetRange } from '../data/types';
import type { IndicatorDistribution } from './types';

export const DEFAULT_IDEAL_TEMP = 20;
export const DEFAULT_IDEAL_TEMP_HALF_WIDTH = 2;

export function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Computes a linear-interpolated quantile on a pre-sorted ascending numeric array.
 * `q` must be in [0, 1].
 */
export function quantileSorted(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return NaN;
  if (sorted.length === 1) return sorted[0];
  const clampedQ = clamp(q, 0, 1);
  const pos = (sorted.length - 1) * clampedQ;
  const lowerIdx = Math.floor(pos);
  const upperIdx = Math.ceil(pos);
  if (lowerIdx === upperIdx) return sorted[lowerIdx];
  const weight = pos - lowerIdx;
  return sorted[lowerIdx] * (1 - weight) + sorted[upperIdx] * weight;
}

/**
 * Computes cross-country distribution statistics and robust winsorization bounds
 * using Tukey IQR fences (Q1 - 1.5*IQR, Q3 + 1.5*IQR) clamped to the observed
 * [min, max], with graceful fallback to [p05, p95] and [min, max] when IQR == 0.
 */
export function computeDistribution(
  indicatorId: string,
  values: readonly number[]
): IndicatorDistribution | null {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return null;

  const sorted = [...finite].sort((a, b) => a - b);
  const count = sorted.length;
  const min = sorted[0];
  const max = sorted[count - 1];
  const p05 = quantileSorted(sorted, 0.05);
  const p25 = quantileSorted(sorted, 0.25);
  const median = quantileSorted(sorted, 0.5);
  const p75 = quantileSorted(sorted, 0.75);
  const p95 = quantileSorted(sorted, 0.95);
  const iqr = p75 - p25;

  let lowerBound: number;
  let upperBound: number;

  if (count >= 4 && iqr > 0) {
    lowerBound = Math.max(min, p25 - 1.5 * iqr);
    upperBound = Math.min(max, p75 + 1.5 * iqr);
  } else if (p95 > p05) {
    lowerBound = p05;
    upperBound = p95;
  } else {
    lowerBound = min;
    upperBound = max;
  }

  if (upperBound <= lowerBound) {
    lowerBound = min;
    upperBound = max;
  }

  return {
    indicatorId,
    count,
    min,
    max,
    p05,
    p25,
    median,
    p75,
    p95,
    iqr,
    lowerBound,
    upperBound,
  };
}

/**
 * Resolves the effective TargetRange for a `target_range` indicator, dynamically
 * shifting the ideal window when `indicator.isClimateTemp` is true.
 */
export function resolveTargetRange(
  indicator: IndicatorDefinition,
  idealTemp?: number,
  idealTempHalfWidth: number = DEFAULT_IDEAL_TEMP_HALF_WIDTH
): TargetRange | undefined {
  if (indicator.direction !== 'target_range') return undefined;

  if (indicator.isClimateTemp && idealTemp !== undefined && Number.isFinite(idealTemp)) {
    const half = Math.max(0.5, idealTempHalfWidth);
    const min = idealTemp - half;
    const max = idealTemp + half;
    const base = indicator.targetRange;
    const defaultFalloffMin = min - 20;
    const defaultFalloffMax = max + 15;
    const falloffMin =
      base?.falloffMin !== undefined ? Math.min(base.falloffMin, min - 8) : defaultFalloffMin;
    const falloffMax =
      base?.falloffMax !== undefined ? Math.max(base.falloffMax, max + 8) : defaultFalloffMax;

    return {
      min,
      max,
      ideal: idealTemp,
      falloffMin,
      falloffMax,
    };
  }

  return indicator.targetRange;
}

/**
 * Normalizes a single raw value into [0, 100] using robust winsorized bounds
 * and indicator directionality. Returns null if the raw value is missing/non-finite.
 */
export function normalizeValue(
  value: number | null | undefined,
  distribution: IndicatorDistribution | null,
  indicator: IndicatorDefinition,
  idealTemp?: number,
  idealTempHalfWidth?: number
): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }

  if (indicator.direction === 'target_range') {
    const target = resolveTargetRange(indicator, idealTemp, idealTempHalfWidth);
    if (!target) {
      return 50;
    }

    if (value >= target.min && value <= target.max) {
      return 100;
    }

    const windowSpan = Math.max(target.max - target.min, 1);

    if (value < target.min) {
      const fallbackMin = distribution
        ? Math.min(distribution.lowerBound, target.min - windowSpan * 3)
        : target.min - windowSpan * 3;
      let falloffMin = target.falloffMin ?? fallbackMin;
      if (falloffMin >= target.min) {
        falloffMin = target.min - 1;
      }
      const ratio = (value - falloffMin) / (target.min - falloffMin);
      return clamp(ratio * 100, 0, 100);
    }

    // value > target.max
    const fallbackMax = distribution
      ? Math.max(distribution.upperBound, target.max + windowSpan * 3)
      : target.max + windowSpan * 3;
    let falloffMax = target.falloffMax ?? fallbackMax;
    if (falloffMax <= target.max) {
      falloffMax = target.max + 1;
    }
    const ratio = (falloffMax - value) / (falloffMax - target.max);
    return clamp(ratio * 100, 0, 100);
  }

  if (!distribution) return null;

  const span = distribution.upperBound - distribution.lowerBound;
  if (span <= 0) {
    // All countries share the exact same value.
    return 50;
  }

  const clipped = clamp(value, distribution.lowerBound, distribution.upperBound);
  const ratio = (clipped - distribution.lowerBound) / span;

  if (indicator.direction === 'higher_is_better') {
    return clamp(ratio * 100, 0, 100);
  }

  // lower_is_better
  return clamp((1 - ratio) * 100, 0, 100);
}

/**
 * Computes direction-aligned midpoint percentile rank (0-100) for each normalized score
 * across all countries that have a non-null score for the indicator.
 */
export function computePercentilesFromScores(
  scoresByIso3: Record<string, number | null>
): Record<string, number | null> {
  const validScores: number[] = [];
  for (const score of Object.values(scoresByIso3)) {
    if (score !== null && Number.isFinite(score)) {
      validScores.push(score);
    }
  }

  const total = validScores.length;
  const result: Record<string, number | null> = {};

  if (total === 0) {
    for (const iso3 of Object.keys(scoresByIso3)) {
      result[iso3] = null;
    }
    return result;
  }

  for (const [iso3, score] of Object.entries(scoresByIso3)) {
    if (score === null || !Number.isFinite(score)) {
      result[iso3] = null;
      continue;
    }
    let below = 0;
    let equal = 0;
    for (const other of validScores) {
      if (other < score) below += 1;
      else if (other === score) equal += 1;
    }
    result[iso3] = ((below + 0.5 * equal) / total) * 100;
  }

  return result;
}
