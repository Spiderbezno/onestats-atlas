import React, { useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlasRaw from 'world-atlas/countries-110m.json';
import { COUNTRY_BY_NUMERIC } from '../data/countries';
import type { RegionId } from '../data/types';
import { useI18n } from '../i18n';
import {
  CHOROPLETH_STOPS,
  FILTERED_OUT_FILL,
  NO_DATA_FILL,
  formatCoverage,
  formatScore,
  scoreToChoroplethColor,
} from './format';

export interface MapCountryDatum {
  iso3: string;
  name: string;
  region: RegionId;
  rank: number | null;
  score: number | null;
  coverage: number;
  confidence: 'High' | 'Medium' | 'Low';
  topStrengthLabel: string | null;
  meetsCoverage: boolean;
  matchesRegion: boolean;
  matchesSearch: boolean;
}

interface WorldChoroplethMapProps {
  dataByIso3: Record<string, MapCountryDatum>;
  selectedIso3: string | null;
  pinnedIso3s: string[];
  onSelectCountry: (iso3: string) => void;
  onTogglePin: (iso3: string) => void;
}

interface PrecomputedFeature {
  key: string;
  numericId: string;
  iso3: string | null;
  fallbackName: string;
  pathD: string;
}

const MAP_WIDTH = 980;
const MAP_HEIGHT = 490;

interface WorldTopology extends Topology {
  objects: {
    countries: GeometryCollection<{ name?: string }>;
  };
}

/**
 * Precompute Natural Earth SVG geometry once at module load so slider drags
 * only update SVG fill attributes (<16ms frame budget).
 */
function buildMapGeometry(): {
  features: PrecomputedFeature[];
  graticulePath: string;
  outlinePath: string;
} {
  const topology = worldAtlasRaw as unknown as WorldTopology;
  const geo = feature(topology, topology.objects.countries);

  const projection = geoNaturalEarth1()
    .scale(178)
    .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 16]);

  const pathGen = geoPath(projection);
  const graticulePath = pathGen(geoGraticule10()) ?? '';
  const outlinePath = pathGen({ type: 'Sphere' }) ?? '';

  const features: PrecomputedFeature[] = [];
  for (const feat of geo.features) {
    const rawId = feat.id !== undefined ? String(feat.id).padStart(3, '0') : '';
    // Exclude Antarctica (010) to maximize cartographic space for inhabited nations
    if (rawId === '010') continue;

    const d = pathGen(feat);
    if (!d) continue;

    const meta = COUNTRY_BY_NUMERIC[rawId];
    features.push({
      key: rawId || feat.properties?.name || String(features.length),
      numericId: rawId,
      iso3: meta?.iso3 ?? null,
      fallbackName: meta?.name ?? feat.properties?.name ?? 'Unknown territory',
      pathD: d,
    });
  }

  return { features, graticulePath, outlinePath };
}

const MAP_GEOMETRY = buildMapGeometry();

export const WorldChoroplethMap: React.FC<WorldChoroplethMapProps> = ({
  dataByIso3,
  selectedIso3,
  pinnedIso3s,
  onSelectCountry,
  onTogglePin,
}) => {
  const { t, getConfidenceLabel } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<{
    iso3: string | null;
    fallbackName: string;
    x: number;
    y: number;
  } | null>(null);

  const pinnedSet = useMemo(() => new Set(pinnedIso3s), [pinnedIso3s]);

  const handleMouseMove = (
    e: React.MouseEvent<SVGPathElement>,
    iso3: string | null,
    fallbackName: string
  ) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHovered({
      iso3,
      fallbackName,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const hoveredDatum = hovered?.iso3 ? dataByIso3[hovered.iso3] : undefined;

  const containerWidth = containerRef.current?.clientWidth ?? MAP_WIDTH;
  const tooltipOnLeft = hovered ? hovered.x > containerWidth * 0.64 : false;

  return (
    <div
      ref={containerRef}
      className="relative bg-sheet border border-rule select-none overflow-hidden"
    >
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="w-full h-auto block"
        role="img"
        aria-label={t('map.title')}
      >
        <defs>
          <clipPath id="atlas-sphere-clip">
            <path d={MAP_GEOMETRY.outlinePath} />
          </clipPath>
        </defs>

        {/* Cartographic ocean backdrop */}
        <path
          d={MAP_GEOMETRY.outlinePath}
          fill="#F3F1EB"
          stroke="#CFC9BC"
          strokeWidth={1}
        />

        {/* Fine Swiss graticule grid */}
        <path
          d={MAP_GEOMETRY.graticulePath}
          fill="none"
          stroke="#E5E0D5"
          strokeWidth={0.55}
          clipPath="url(#atlas-sphere-clip)"
        />

        {/* Country polygons */}
        <g clipPath="url(#atlas-sphere-clip)">
          {MAP_GEOMETRY.features.map((feat) => {
            const datum = feat.iso3 ? dataByIso3[feat.iso3] : undefined;
            const isSelected = feat.iso3 !== null && feat.iso3 === selectedIso3;
            const isPinned = feat.iso3 !== null && pinnedSet.has(feat.iso3);
            const isHovered =
              hovered !== null &&
              ((feat.iso3 && hovered.iso3 === feat.iso3) ||
                (!feat.iso3 && hovered.fallbackName === feat.fallbackName));

            let fill = NO_DATA_FILL;
            let fillOpacity = 1;

            if (datum) {
              if (!datum.matchesRegion || !datum.matchesSearch) {
                fill = FILTERED_OUT_FILL;
                fillOpacity = 0.65;
              } else if (!datum.meetsCoverage || datum.score === null) {
                fill = NO_DATA_FILL;
              } else {
                fill = scoreToChoroplethColor(datum.score);
              }
            }

            const stroke = isSelected
              ? '#14171A'
              : isPinned
                ? '#C84B31'
                : isHovered
                  ? '#14171A'
                  : '#F6F4EF';
            const strokeWidth = isSelected ? 1.6 : isPinned ? 1.4 : isHovered ? 1.15 : 0.55;

            return (
              <path
                key={feat.key}
                d={feat.pathD}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={strokeWidth}
                className={
                  feat.iso3
                    ? 'cursor-pointer transition-[fill] duration-75 outline-none'
                    : 'cursor-default'
                }
                tabIndex={feat.iso3 ? 0 : -1}
                aria-label={
                  datum
                    ? `${datum.name}, ${t('leaderboard.col.score')} ${formatScore(datum.score)}`
                    : feat.fallbackName
                }
                onMouseMove={(e) => handleMouseMove(e, feat.iso3, feat.fallbackName)}
                onMouseLeave={() => setHovered(null)}
                onClick={(e) => {
                  if (!feat.iso3) return;
                  if (e.shiftKey) {
                    onTogglePin(feat.iso3);
                  } else {
                    onSelectCountry(feat.iso3);
                  }
                }}
                onKeyDown={(e) => {
                  if (!feat.iso3) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (e.shiftKey) {
                      onTogglePin(feat.iso3);
                    } else {
                      onSelectCountry(feat.iso3);
                    }
                  }
                }}
              />
            );
          })}
        </g>
      </svg>

      {/* Bottom cartographic legend bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-t border-rule bg-paper/60 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-muted font-medium">{t('map.legend.score')}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] text-slate-muted tabular-nums">0</span>
            <div
              className="w-36 h-2.5 border border-rule/80"
              style={{
                background: `linear-gradient(90deg, ${CHOROPLETH_STOPS.map((s) => `${s.color} ${s.score}%`).join(', ')})`,
              }}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] text-slate-muted tabular-nums">100</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-slate-muted ml-2">
            <span
              className="inline-block w-3 h-2.5 border border-rule"
              style={{ backgroundColor: NO_DATA_FILL }}
            />
            <span>{t('map.legend.noData')}</span>
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 border-2 border-vermilion bg-sheet" />
            <span>
              {t('leaderboard.pinned')} ({pinnedIso3s.length}/3)
            </span>
          </span>
          <span className="hidden sm:inline">{t('map.tooltip.clickInspect')}</span>
        </div>
      </div>

      {/* Smooth cursor-following hover tooltip */}
      {hovered && (
        <div
          className="pointer-events-none absolute z-20 w-60 bg-sheet/95 backdrop-blur-sm border border-ink/20 shadow-md px-3.5 py-2.5 text-xs"
          style={{
            left: tooltipOnLeft
              ? Math.max(12, hovered.x - 256)
              : Math.min(containerWidth - 252, hovered.x + 16),
            top: Math.max(12, hovered.y - 12),
          }}
        >
          <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-rule">
            <span className="font-serif text-[15px] font-medium text-ink leading-tight">
              {hoveredDatum?.name ?? hovered.fallbackName}
            </span>
            {hoveredDatum?.rank !== null && hoveredDatum?.rank !== undefined && (
              <span className="font-mono text-[11px] font-semibold text-vermilion tabular-nums">
                #{hoveredDatum.rank}
              </span>
            )}
          </div>

          {hoveredDatum ? (
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-muted">{t('dossier.compositeScore')}</span>
                <span className="font-mono font-semibold text-ink tabular-nums">
                  {hoveredDatum.meetsCoverage
                    ? formatScore(hoveredDatum.score)
                    : t('map.tooltip.unranked')}
                </span>
              </div>
              {hoveredDatum.topStrengthLabel && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-muted">{t('dossier.topStrength')}</span>
                  <span className="font-medium text-ink truncate">
                    {hoveredDatum.topStrengthLabel}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-muted">{t('dossier.coverage')}</span>
                <span className="font-mono tabular-nums text-ink">
                  {formatCoverage(hoveredDatum.coverage)} (
                  {getConfidenceLabel(hoveredDatum.confidence, true)})
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-1.5 text-slate-muted">{t('dossier.noData')}</p>
          )}
        </div>
      )}
    </div>
  );
};
