import React, { useEffect, useMemo } from 'react';
import { Check, Plus, TrendingDown, TrendingUp, Minus, X } from 'lucide-react';
import type { IndicatorDefinition, PillarDefinition, PillarId } from '../data/types';
import {
  PILLAR_ORDER,
  type CountryScore,
  type TrendDirectionStatus,
} from '../engine';
import { useI18n } from '../i18n';
import {
  formatCoverage,
  formatDelta,
  formatIndicatorFromDef,
  formatScore,
  getSourceTag,
} from './format';
import { SparklineChart } from './SparklineChart';

interface CountryDossierDrawerProps {
  country: CountryScore | null;
  pillars: PillarDefinition[];
  indicators: IndicatorDefinition[];
  isPinned: boolean;
  canPinMore: boolean;
  onClose: () => void;
  onTogglePin: (iso3: string) => void;
}

function trendBadgeClasses(status: TrendDirectionStatus): string {
  switch (status) {
    case 'improving':
      return 'text-[#175159] bg-[#E5F0EE] border-[#BBD6D1]';
    case 'worsening':
      return 'text-[#9B2E19] bg-[#FBECE8] border-[#EBC5BC]';
    case 'stable':
    default:
      return 'text-slate-muted bg-paper border-rule';
  }
}

export const CountryDossierDrawer: React.FC<CountryDossierDrawerProps> = ({
  country,
  pillars,
  indicators,
  isPinned,
  canPinMore,
  onClose,
  onTogglePin,
}) => {
  const { t, getPillarLabel, getIndicatorLabel, getRegionLabel, getConfidenceLabel } = useI18n();

  useEffect(() => {
    if (!country) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [country, onClose]);

  const pillarMap = useMemo(
    () => Object.fromEntries(pillars.map((p) => [p.id, p])) as Record<PillarId, PillarDefinition>,
    [pillars]
  );

  const indicatorsByPillar = useMemo(() => {
    const map: Record<PillarId, IndicatorDefinition[]> = {
      macro: [],
      quality_of_life: [],
      digital: [],
      openness: [],
      climate: [],
    };
    for (const ind of indicators) {
      map[ind.pillar]?.push(ind);
    }
    return map;
  }, [indicators]);

  if (!country) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-ink/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${country.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-paper h-full border-l border-rule shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dossier Header */}
        <div className="px-6 py-5 bg-sheet border-b border-rule flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-muted font-mono">
              <span>{country.iso3}</span>
              <span>/</span>
              <span className="font-sans">{getRegionLabel(country.region)}</span>
              <span>/</span>
              <span className="font-sans">{country.subregion}</span>
            </div>
            <h2 className="mt-1 font-serif text-3xl font-medium text-ink leading-tight">
              {country.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-slate-muted block">{t('dossier.compositeScore')}</span>
                <span className="font-mono text-xl font-semibold text-ink tabular-nums">
                  {formatScore(country.compositeScore)}
                </span>
                <span className="font-mono text-xs text-slate-muted"> / 100</span>
              </div>
              <div className="h-8 w-px bg-rule" />
              <div>
                <span className="text-slate-muted block">{t('dossier.globalRank')}</span>
                <span className="font-mono text-xl font-semibold text-vermilion tabular-nums">
                  {country.globalRank !== null ? `#${country.globalRank}` : t('map.tooltip.unranked')}
                </span>
              </div>
              <div className="h-8 w-px bg-rule" />
              <div>
                <span className="text-slate-muted block">{t('dossier.coverage')}</span>
                <span className="font-mono text-base font-medium text-ink tabular-nums">
                  {formatCoverage(country.coverage)}
                </span>
                <span className="ml-1.5 text-slate-muted">
                  ({country.availableIndicators}/{country.totalIndicators},{' '}
                  {getConfidenceLabel(country.confidence, true)})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePin(country.iso3)}
              disabled={!isPinned && !canPinMore}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors ${
                isPinned
                  ? 'bg-vermilion text-white border-vermilion'
                  : 'bg-sheet text-ink border-rule hover:border-ink disabled:opacity-40'
              }`}
            >
              {isPinned ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>
                {isPinned ? t('dossier.pinnedToCompare') : t('dossier.pinToCompare')}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('dossier.close')}
              className="p-1.5 text-slate-muted hover:text-ink border border-rule bg-sheet hover:border-ink/40 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Dossier Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Pillar Overview Strip */}
          <section aria-label={t('dossier.pillarBreakdown')} className="bg-sheet border border-rule p-4">
            <h3 className="text-xs font-semibold text-ink mb-3">{t('dossier.pillarBreakdown')}</h3>
            <div className="space-y-2.5">
              {PILLAR_ORDER.map((pid) => {
                const p = pillarMap[pid];
                const ps = country.pillars[pid];
                if (!p || !ps) return null;
                const pLabel = getPillarLabel(pid);
                const widthPct = ps.score !== null ? Math.max(0, Math.min(100, ps.score)) : 0;

                return (
                  <div key={pid} className="grid grid-cols-[120px_1fr_52px] items-center gap-3 text-xs">
                    <span className="font-medium text-ink truncate" title={pLabel.title}>
                      {pLabel.shortTitle}
                    </span>
                    <div className="h-2 bg-paper border border-rule/70 overflow-hidden">
                      <div
                        className="h-full transition-all duration-200"
                        style={{ width: `${widthPct}%`, backgroundColor: p.color }}
                      />
                    </div>
                    <span className="font-mono text-right font-semibold text-ink tabular-nums">
                      {formatScore(ps.score)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Indicator Breakdown by Pillar */}
          {PILLAR_ORDER.map((pid) => {
            const p = pillarMap[pid];
            const pillarIndicators = indicatorsByPillar[pid];
            if (!p || !pillarIndicators.length) return null;
            const pLabel = getPillarLabel(pid);

            return (
              <section key={pid} className="space-y-2.5">
                <div className="flex items-baseline justify-between border-b border-ink/20 pb-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block w-2.5 h-2.5"
                      style={{ backgroundColor: p.color }}
                    />
                    <h3 className="font-serif text-lg font-medium text-ink">{pLabel.title}</h3>
                  </div>
                  <span className="font-mono text-xs text-slate-muted tabular-nums">
                    {t('leaderboard.col.score')}: {formatScore(country.pillars[pid]?.score)}
                  </span>
                </div>

                <div className="bg-sheet border border-rule divide-y divide-rule">
                  {pillarIndicators.map((ind) => {
                    const scoreObj = country.indicators[ind.id];
                    const sourceTag = getSourceTag(ind.id, ind.source);
                    const indLabel = getIndicatorLabel(ind);

                    return (
                      <div
                        key={ind.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-ink leading-snug">
                              {indLabel.title}
                            </span>
                            <span
                              className="font-mono text-[10px] px-1.5 py-0.5 bg-paper border border-rule text-slate-muted"
                              title={`${ind.id} (${ind.sourceName})`}
                            >
                              {sourceTag}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <span className="font-mono text-lg font-semibold text-ink tabular-nums">
                              {formatIndicatorFromDef(scoreObj?.rawValue, ind)}
                            </span>
                            <span className="text-xs text-slate-muted">
                              {ind.unit}
                              {scoreObj?.latestYear ? ` (${scoreObj.latestYear})` : ''}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                            <span className="font-mono tabular-nums text-ink">
                              {t('leaderboard.col.score')}:{' '}
                              <strong>{formatScore(scoreObj?.normalizedScore)}</strong>
                            </span>
                            {scoreObj?.percentile !== null &&
                              scoreObj?.percentile !== undefined && (
                                <span className="font-mono tabular-nums text-slate-muted">
                                  {t('dossier.percentile', { pct: Math.round(scoreObj.percentile) })}
                                </span>
                              )}

                            {scoreObj?.trend && (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 border font-mono tabular-nums ${trendBadgeClasses(scoreObj.trend.directionStatus)}`}
                                title={`${scoreObj.trend.startYear}–${scoreObj.trend.endYear}`}
                              >
                                {scoreObj.trend.delta > 0 ? (
                                  <TrendingUp className="w-3 h-3" />
                                ) : scoreObj.trend.delta < 0 ? (
                                  <TrendingDown className="w-3 h-3" />
                                ) : (
                                  <Minus className="w-3 h-3" />
                                )}
                                <span>
                                  {formatDelta(scoreObj.trend.delta, ind.format, ind.decimals)} (
                                  {scoreObj.trend.startYear}–{scoreObj.trend.endYear})
                                </span>
                              </span>
                            )}

                            {scoreObj?.climateDelta2040 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-vermilion/30 bg-vermilion/10 text-vermilion font-mono tabular-nums">
                                {t('dossier.projection2040')}{' '}
                                {formatDelta(
                                  scoreObj.climateDelta2040.delta,
                                  ind.format,
                                  ind.decimals
                                )}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          <SparklineChart
                            series={scoreObj?.series ?? []}
                            projection2040={scoreObj?.projection2040}
                            color={p.color}
                            format={ind.format}
                            decimals={ind.decimals}
                            label={indLabel.shortTitle}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
