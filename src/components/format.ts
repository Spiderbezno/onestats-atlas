import type { IndicatorDefinition, ValueFormat } from '../data/types';

/**
 * Sequential sand-to-deep-teal cartographic choropleth scale for 0-100 scores.
 * Designed for high visual clarity on warm archival paper (#F6F4EF).
 */
export const CHOROPLETH_STOPS: ReadonlyArray<{ score: number; color: string; label: string }> = [
  { score: 0, color: '#E8DFCF', label: '0' },
  { score: 25, color: '#C6D6CE', label: '25' },
  { score: 50, color: '#84B0A8', label: '50' },
  { score: 75, color: '#397B7C', label: '75' },
  { score: 100, color: '#12414B', label: '100' },
];

export const NO_DATA_FILL = '#EBE7DE';
export const FILTERED_OUT_FILL = '#EFECE5';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Smooth piecewise-linear RGB interpolation across the cartographic choropleth scale.
 */
export function scoreToChoroplethColor(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return NO_DATA_FILL;
  }
  const clamped = Math.max(0, Math.min(100, score));
  for (let i = 0; i < CHOROPLETH_STOPS.length - 1; i++) {
    const a = CHOROPLETH_STOPS[i];
    const b = CHOROPLETH_STOPS[i + 1];
    if (clamped >= a.score && clamped <= b.score) {
      const t = (clamped - a.score) / (b.score - a.score);
      const [r1, g1, b1] = hexToRgb(a.color);
      const [r2, g2, b2] = hexToRgb(b.color);
      return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
    }
  }
  return CHOROPLETH_STOPS[CHOROPLETH_STOPS.length - 1].color;
}

/**
 * Format a raw indicator value using its metadata format & decimal precision.
 */
export function formatIndicatorValue(
  value: number | null | undefined,
  format: ValueFormat,
  decimals = 1,
  unit?: string
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }

  const fixed = Math.max(0, Math.min(3, decimals));

  switch (format) {
    case 'currency': {
      const abs = Math.abs(value);
      if (abs >= 1_000_000_000) {
        return `$${(value / 1_000_000_000).toFixed(1)}B`;
      }
      if (abs >= 1_000_000) {
        return `$${(value / 1_000_000).toFixed(1)}M`;
      }
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: fixed,
        minimumFractionDigits: fixed,
      }).format(value);
    }
    case 'percent':
      return `${value.toFixed(fixed)}%`;
    case 'years':
      return `${value.toFixed(fixed)} yrs`;
    case 'temperature':
      return `${value.toFixed(fixed)}°C`;
    case 'days':
      return `${value.toFixed(fixed)} d`;
    case 'index':
      return value.toFixed(fixed);
    case 'number':
    default: {
      const formatted = new Intl.NumberFormat('en-US', {
        maximumFractionDigits: fixed,
        minimumFractionDigits: fixed,
      }).format(value);
      return unit && unit.length <= 6 && !formatted.includes(unit)
        ? `${formatted} ${unit}`
        : formatted;
    }
  }
}

export function formatIndicatorFromDef(
  value: number | null | undefined,
  def: IndicatorDefinition
): string {
  return formatIndicatorValue(value, def.format, def.decimals, def.unit);
}

export function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return '—';
  }
  return score.toFixed(1);
}

export function formatCoverage(coverage: number | null | undefined): string {
  if (coverage === null || coverage === undefined || !Number.isFinite(coverage)) {
    return '0%';
  }
  const pct = Math.max(0, Math.min(100, coverage));
  return `${Math.round(pct)}%`;
}

export function formatDelta(
  delta: number | null | undefined,
  format: ValueFormat,
  decimals = 1
): string {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) {
    return '—';
  }
  const sign = delta > 0 ? '+' : '';
  const fixed = Math.max(0, Math.min(2, decimals));
  switch (format) {
    case 'percent':
      return `${sign}${delta.toFixed(fixed)} pp`;
    case 'temperature':
      return `${sign}${delta.toFixed(fixed)}°C`;
    case 'years':
      return `${sign}${delta.toFixed(fixed)} yr`;
    case 'days':
      return `${sign}${delta.toFixed(fixed)} d`;
    case 'currency': {
      const abs = Math.abs(delta);
      if (abs >= 1000) {
        return `${sign}$${(delta / 1000).toFixed(1)}k`;
      }
      return `${sign}$${delta.toFixed(0)}`;
    }
    default:
      return `${sign}${delta.toFixed(fixed)}`;
  }
}

export function formatFetchTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

export function getSourceTag(indicatorId: string, source: string): string {
  if (indicatorId.includes(':')) {
    return `${indicatorId.split(':')[0]}:`;
  }
  return `${source}:`;
}
