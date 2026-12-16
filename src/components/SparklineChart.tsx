import React from 'react';
import type { TimeSeriesPoint, ValueFormat } from '../data/types';
import { formatIndicatorValue } from './format';

interface SparklineChartProps {
  series: TimeSeriesPoint[];
  projection2040?: number | null;
  color?: string;
  format: ValueFormat;
  decimals?: number;
  width?: number;
  height?: number;
  label?: string;
}

/**
 * Editorial SVG time-series sparkline with optional 2040 climate projection trajectory.
 */
export const SparklineChart: React.FC<SparklineChartProps> = ({
  series,
  projection2040,
  color = '#1E5B63',
  format,
  decimals = 1,
  width = 220,
  height = 54,
  label,
}) => {
  const valid = series.filter((p) => Number.isFinite(p.year) && Number.isFinite(p.value));

  if (valid.length === 0 && (projection2040 === null || projection2040 === undefined)) {
    return (
      <div
        className="flex items-center justify-center text-xs text-slate-muted font-mono border border-dashed border-rule/80 bg-paper/50"
        style={{ width, height }}
      >
        No historical series
      </div>
    );
  }

  const hasProjection =
    projection2040 !== null &&
    projection2040 !== undefined &&
    Number.isFinite(projection2040);

  const allPoints: TimeSeriesPoint[] = hasProjection
    ? [...valid, { year: 2040, value: projection2040 }]
    : valid;

  const minYear = Math.min(...allPoints.map((p) => p.year));
  const maxYear = Math.max(...allPoints.map((p) => p.year));
  const yearSpan = Math.max(1, maxYear - minYear);

  const rawMinVal = Math.min(...allPoints.map((p) => p.value));
  const rawMaxVal = Math.max(...allPoints.map((p) => p.value));
  const valSpan = rawMaxVal - rawMinVal;
  const padVal = valSpan === 0 ? Math.max(1, Math.abs(rawMinVal) * 0.1) : valSpan * 0.14;
  const minVal = rawMinVal - padVal;
  const maxVal = rawMaxVal + padVal;

  const padLeft = 4;
  const padRight = 6;
  const padTop = 7;
  const padBottom = 16;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const xOf = (year: number) => padLeft + ((year - minYear) / yearSpan) * innerW;
  const yOf = (val: number) =>
    padTop + innerH - ((val - minVal) / (maxVal - minVal)) * innerH;

  const histPath =
    valid.length > 0
      ? valid
          .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.year).toFixed(1)},${yOf(p.value).toFixed(1)}`)
          .join(' ')
      : '';

  const areaPath =
    valid.length > 1
      ? `${histPath} L${xOf(valid[valid.length - 1].year).toFixed(1)},${(padTop + innerH).toFixed(1)} L${xOf(valid[0].year).toFixed(1)},${(padTop + innerH).toFixed(1)} Z`
      : '';

  const lastHist = valid.length > 0 ? valid[valid.length - 1] : null;
  const firstYear = valid.length > 0 ? valid[0].year : 2040;
  const endYear = hasProjection ? 2040 : lastHist ? lastHist.year : minYear;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="block overflow-visible"
      role="img"
      aria-label={label ? `${label} time series` : 'Indicator time series'}
    >
      {/* Baseline rule */}
      <line
        x1={padLeft}
        y1={padTop + innerH}
        x2={width - padRight}
        y2={padTop + innerH}
        stroke="#DCD7CC"
        strokeWidth={1}
      />

      {/* Subtle area wash under historical line */}
      {areaPath && <path d={areaPath} fill={color} fillOpacity={0.08} />}

      {/* Historical trend line */}
      {histPath && (
        <path
          d={histPath}
          fill="none"
          stroke={color}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* 2040 Climate projection dashed segment */}
      {hasProjection && lastHist && (
        <line
          x1={xOf(lastHist.year)}
          y1={yOf(lastHist.value)}
          x2={xOf(2040)}
          y2={yOf(projection2040)}
          stroke="#C84B31"
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
      )}

      {/* Latest historical point */}
      {lastHist && (
        <circle
          cx={xOf(lastHist.year)}
          cy={yOf(lastHist.value)}
          r={2.5}
          fill={color}
        />
      )}

      {/* 2040 Projection endpoint */}
      {hasProjection && (
        <circle
          cx={xOf(2040)}
          cy={yOf(projection2040)}
          r={3}
          fill="#FFFFFF"
          stroke="#C84B31"
          strokeWidth={1.75}
        />
      )}

      {/* Axis year ticks */}
      <text
        x={padLeft}
        y={height - 2}
        className="fill-slate-muted font-mono"
        fontSize={9}
      >
        {firstYear}
      </text>
      <text
        x={width - padRight}
        y={height - 2}
        textAnchor="end"
        className="font-mono"
        fill={hasProjection ? '#C84B31' : '#5A6470'}
        fontSize={9}
      >
        {hasProjection ? `2040 (${formatIndicatorValue(projection2040, format, decimals)})` : endYear}
      </text>
    </svg>
  );
};
