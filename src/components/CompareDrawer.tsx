import React, { useEffect, useState } from 'react';
import { Award, Download, Scale, Trash2, X } from 'lucide-react';
import type { PillarDefinition, PillarId } from '../data/types';
import type { CountryScore, HeadToHeadComparison, ScoringConfig } from '../engine';
import { downloadBlobAsPng, renderComparisonCardPng } from '../export';
import { useI18n } from '../i18n';
import {
  formatCoverage,
  formatDelta,
  formatIndicatorValue,
  formatScore,
  getSourceTag,
} from './format';

interface CompareTrayProps {
  pinnedCountries: CountryScore[];
  onRemovePin: (iso3: string) => void;
  onClearPins: () => void;
  onOpenCompare: () => void;
}

export const CompareTray: React.FC<CompareTrayProps> = ({
  pinnedCountries,
  onRemovePin,
  onClearPins,
  onOpenCompare,
}) => {
  const { t } = useI18n();

  if (pinnedCountries.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-3xl bg-ink text-paper border border-ink shadow-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-paper/80 mr-1">
          <Scale className="w-3.5 h-3.5 text-vermilion" />
          <span>{t('leaderboard.compareButton', { count: `${pinnedCountries.length}/3` })}</span>
        </span>
        {pinnedCountries.map((c) => (
          <span
            key={c.iso3}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/10 border border-white/15 text-xs"
          >
            <span className="font-medium">{c.name}</span>
            <span className="font-mono text-[11px] text-paper/75 tabular-nums">
              {formatScore(c.compositeScore)}
            </span>
            <button
              type="button"
              onClick={() => onRemovePin(c.iso3)}
              aria-label={t('compare.removeCountry', { name: c.name })}
              className="text-paper/70 hover:text-white ml-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClearPins}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-paper/75 hover:text-white transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t('compare.clearAll')}</span>
        </button>
        <button
          type="button"
          disabled={pinnedCountries.length < 2}
          onClick={onOpenCompare}
          className="px-3.5 py-1.5 text-xs font-semibold bg-vermilion text-white hover:bg-[#b53e25] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {pinnedCountries.length < 2
            ? t('compare.needMore')
            : t('leaderboard.compareButton', { count: pinnedCountries.length })}
        </button>
      </div>
    </div>
  );
};

interface CompareModalProps {
  open: boolean;
  comparison: HeadToHeadComparison | null;
  config?: ScoringConfig;
  pillars: PillarDefinition[];
  onClose: () => void;
  onRemovePin: (iso3: string) => void;
  onInspectCountry: (iso3: string) => void;
}

export const CompareModal: React.FC<CompareModalProps> = ({
  open,
  comparison,
  config,
  pillars,
  onClose,
  onRemovePin,
  onInspectCountry,
}) => {
  const { locale, t, getPillarLabel, getIndicatorLabel, getRegionLabel } = useI18n();
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !comparison || comparison.countries.length < 2) return null;

  const pillarMap = Object.fromEntries(pillars.map((p) => [p.id, p])) as Record<
    PillarId,
    PillarDefinition
  >;

  const handleExportPng = async () => {
    if (isExporting) return;
    try {
      setIsExporting(true);
      const blob = await renderComparisonCardPng({
        comparison,
        config,
        locale,
      });
      const slug = comparison.countries.map((c) => c.iso3.toLowerCase()).join('-vs-');
      downloadBlobAsPng(blob, `onestats-atlas-compare-${slug}.png`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('compare.title')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-paper border border-rule shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-sheet border-b border-rule flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink leading-tight">
              {t('compare.title')}
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">{t('compare.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportPng}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink text-paper border border-ink hover:bg-vermilion hover:border-vermilion disabled:opacity-50 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? t('masthead.exporting') : t('compare.exportPng')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('compare.close')}
              className="p-1.5 text-slate-muted hover:text-ink border border-rule bg-sheet hover:border-ink/40 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Country Summary Cards */}
          <div
            className={`grid gap-4 ${
              comparison.countries.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            {comparison.countries.map((c) => {
              const isLeader = comparison.overallLeaderIso3 === c.iso3;
              const advantages = comparison.advantagesByIso3[c.iso3] ?? [];
              return (
                <div
                  key={c.iso3}
                  className={`bg-sheet border p-4 flex flex-col justify-between ${
                    isLeader ? 'border-vermilion' : 'border-rule'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onInspectCountry(c.iso3);
                          }}
                          className="font-serif text-xl font-medium text-ink hover:text-vermilion text-left transition-colors"
                        >
                          {c.name}
                        </button>
                        <div className="text-xs text-slate-muted">
                          {getRegionLabel(c.region)} / {c.subregion}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemovePin(c.iso3)}
                        aria-label={t('compare.removeCountry', { name: c.name })}
                        className="text-slate-muted hover:text-ink p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-baseline gap-3">
                      <span className="font-mono text-2xl font-semibold text-ink tabular-nums">
                        {formatScore(c.compositeScore)}
                      </span>
                      <span className="font-mono text-xs text-slate-muted tabular-nums">
                        {c.globalRank !== null
                          ? t('map.tooltip.rank', { rank: c.globalRank })
                          : t('map.tooltip.unranked')}
                      </span>
                      <span className="font-mono text-xs text-slate-muted tabular-nums">
                        {t('map.tooltip.coverage', { pct: formatCoverage(c.coverage) })}
                      </span>
                    </div>

                    {isLeader && (
                      <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-vermilion">
                        <Award className="w-3.5 h-3.5" />
                        <span>{t('compare.overallLeader')}</span>
                      </div>
                    )}
                  </div>

                  {advantages.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-rule/80">
                      <div className="text-[11px] font-medium text-slate-muted mb-1">
                        {t('compare.keyAdvantages')}
                      </div>
                      <ul className="space-y-0.5 text-xs text-ink">
                        {advantages.slice(0, 3).map((adv) => {
                          const indLabel = getIndicatorLabel({
                            id: adv.indicatorId,
                            title: adv.title,
                            shortTitle: adv.title,
                            description: '',
                          });
                          return (
                            <li key={adv.indicatorId} className="flex justify-between gap-2">
                              <span className="truncate">{indLabel.title}</span>
                              <span className="font-mono text-[11px] text-[#175159] shrink-0 tabular-nums">
                                {t('compare.leadBy', { pts: adv.scoreLead.toFixed(1) })}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pillar Comparison Table */}
          <section className="bg-sheet border border-rule overflow-x-auto">
            <div className="px-4 py-3 border-b border-rule bg-paper/60">
              <h3 className="text-xs font-semibold text-ink">{t('compare.pillarComparison')}</h3>
            </div>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-rule text-slate-muted">
                  <th className="py-2.5 px-4 font-medium">{t('leaderboard.col.pillars')}</th>
                  {comparison.countries.map((c) => (
                    <th key={c.iso3} className="py-2.5 px-4 text-right font-medium text-ink">
                      {c.name}
                    </th>
                  ))}
                  <th className="py-2.5 px-4 text-right font-medium">{t('compare.spread')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/75">
                {comparison.pillarRows.map((row) => {
                  const p = pillarMap[row.pillarId];
                  const pLabel = getPillarLabel(row.pillarId);
                  return (
                    <tr key={row.pillarId}>
                      <td className="py-2.5 px-4 font-medium text-ink">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="inline-block w-2 h-2"
                            style={{ backgroundColor: p?.color ?? '#1E5B63' }}
                          />
                          <span>{pLabel.title}</span>
                        </span>
                      </td>
                      {comparison.countries.map((c) => {
                        const score = row.scoresByIso3[c.iso3];
                        const isRowLeader = row.leaderIso3 === c.iso3;
                        return (
                          <td
                            key={c.iso3}
                            className={`py-2.5 px-4 text-right font-mono tabular-nums ${
                              isRowLeader
                                ? 'font-semibold text-[#175159] bg-[#E5F0EE]/50'
                                : 'text-ink'
                            }`}
                          >
                            {formatScore(score)}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-4 text-right font-mono text-slate-muted tabular-nums">
                        {row.spread !== null ? `${row.spread.toFixed(1)}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {/* Indicator Comparison Matrix */}
          <section className="bg-sheet border border-rule overflow-x-auto">
            <div className="px-4 py-3 border-b border-rule bg-paper/60">
              <h3 className="text-xs font-semibold text-ink">
                {t('compare.indicatorComparison')}
              </h3>
            </div>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-rule text-slate-muted">
                  <th className="py-2.5 px-4 font-medium min-w-[220px]">
                    {t('dossier.indicatorDetails')}
                  </th>
                  {comparison.countries.map((c) => (
                    <th key={c.iso3} className="py-2.5 px-4 text-right font-medium text-ink min-w-[130px]">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/75">
                {comparison.indicatorRows.map((row) => {
                  const sourceTag = getSourceTag(row.indicatorId, row.source);
                  const indLabel = getIndicatorLabel({
                    id: row.indicatorId,
                    title: row.title,
                    shortTitle: row.shortTitle,
                    description: '',
                  });
                  return (
                    <tr key={row.indicatorId}>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-ink">{indLabel.shortTitle}</div>
                        <div className="text-[11px] text-slate-muted flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono px-1 bg-paper border border-rule text-[10px]">
                            {sourceTag}
                          </span>
                          <span>{row.unit}</span>
                        </div>
                      </td>
                      {comparison.countries.map((c) => {
                        const cell = row.valuesByIso3[c.iso3];
                        const isRowLeader = row.leaderIso3 === c.iso3;
                        return (
                          <td
                            key={c.iso3}
                            className={`py-2.5 px-4 text-right align-top ${
                              isRowLeader ? 'bg-[#E5F0EE]/45' : ''
                            }`}
                          >
                            <div
                              className={`font-mono tabular-nums ${
                                isRowLeader ? 'font-semibold text-[#175159]' : 'text-ink'
                              }`}
                            >
                              {formatIndicatorValue(
                                cell?.rawValue,
                                row.format,
                                row.decimals,
                                row.unit
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-slate-muted tabular-nums mt-0.5">
                              {cell?.normalizedScore !== null &&
                              cell?.normalizedScore !== undefined
                                ? `${t('leaderboard.col.score')} ${formatScore(cell.normalizedScore)}`
                                : t('dossier.noData')}
                              {cell?.latestYear ? ` (${cell.latestYear})` : ''}
                            </div>
                            {cell?.climateDelta2040 && (
                              <div className="text-[10px] font-mono text-vermilion tabular-nums">
                                2040 {formatDelta(cell.climateDelta2040.delta, row.format, row.decimals)}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
};
