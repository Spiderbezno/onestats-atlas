import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus } from 'lucide-react';
import type { PillarDefinition, PillarId } from '../data/types';
import { PILLAR_ORDER, type ConfidenceTier, type CountryScore } from '../engine';
import { useI18n } from '../i18n';
import { formatCoverage, formatScore } from './format';

export type SortField = 'composite' | 'name' | 'coverage' | PillarId;
export type SortDirection = 'asc' | 'desc';

interface LeaderboardTableProps {
  countries: CountryScore[];
  pillars: PillarDefinition[];
  selectedIso3: string | null;
  pinnedIso3s: string[];
  onSelectCountry: (iso3: string) => void;
  onTogglePin: (iso3: string) => void;
}

const DEFAULT_VISIBLE = 30;

function confidenceStyle(tier: ConfidenceTier): string {
  switch (tier) {
    case 'High':
      return 'bg-[#E5F0EE] text-[#175159] border-[#BBD6D1]';
    case 'Medium':
      return 'bg-[#F6EFE2] text-[#83521B] border-[#E3CFAF]';
    case 'Low':
    default:
      return 'bg-[#EFECE6] text-[#5A6470] border-[#D8D3C8]';
  }
}

export const LeaderboardTable: React.FC<LeaderboardTableProps> = ({
  countries,
  pillars,
  selectedIso3,
  pinnedIso3s,
  onSelectCountry,
  onTogglePin,
}) => {
  const { t, getPillarLabel, getConfidenceLabel } = useI18n();
  const [sortField, setSortField] = useState<SortField>('composite');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [showAll, setShowAll] = useState(false);

  const pinnedSet = useMemo(() => new Set(pinnedIso3s), [pinnedIso3s]);
  const pillarMap = useMemo(
    () => Object.fromEntries(pillars.map((p) => [p.id, p])) as Record<PillarId, PillarDefinition>,
    [pillars]
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const sortedCountries = useMemo(() => {
    const copy = [...countries];
    const dir = sortDir === 'asc' ? 1 : -1;

    copy.sort((a, b) => {
      if (sortField === 'name') {
        return a.name.localeCompare(b.name) * dir;
      }
      if (sortField === 'coverage') {
        return (a.coverage - b.coverage) * dir || a.name.localeCompare(b.name);
      }
      if (sortField === 'composite') {
        const av = a.compositeScore ?? -1;
        const bv = b.compositeScore ?? -1;
        return (av - bv) * dir || a.name.localeCompare(b.name);
      }
      const av = a.pillars[sortField]?.score ?? -1;
      const bv = b.pillars[sortField]?.score ?? -1;
      return (av - bv) * dir || a.name.localeCompare(b.name);
    });

    return copy;
  }, [countries, sortField, sortDir]);

  const visibleCountries = showAll
    ? sortedCountries
    : sortedCountries.slice(0, DEFAULT_VISIBLE);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3 inline-block ml-1 text-vermilion" />
    ) : (
      <ArrowUp className="w-3 h-3 inline-block ml-1 text-vermilion" />
    );
  };

  return (
    <section aria-label={t('leaderboard.title')} className="bg-sheet border border-rule">
      <div className="px-4 py-3.5 border-b border-rule flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink leading-tight">
            {t('leaderboard.title')}
          </h2>
          <p className="text-xs text-slate-muted mt-0.5">{t('map.tooltip.clickInspect')}</p>
        </div>
        <span className="font-mono text-xs text-slate-muted tabular-nums">
          {t('leaderboard.subtitle', { count: countries.length })}
        </span>
      </div>

      {countries.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-muted">
          {t('leaderboard.empty')}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-rule bg-paper/70 text-[11px] font-medium text-slate-muted">
                  <th className="py-2.5 pl-4 pr-2 w-12 font-mono">{t('leaderboard.col.rank')}</th>
                  <th className="py-2.5 px-2 min-w-[165px]">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="hover:text-ink transition-colors font-medium"
                    >
                      {t('leaderboard.col.country')}
                      {renderSortIcon('name')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right w-20">
                    <button
                      type="button"
                      onClick={() => handleSort('composite')}
                      className="hover:text-ink transition-colors font-medium"
                    >
                      {t('leaderboard.col.score')}
                      {renderSortIcon('composite')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 min-w-[140px] hidden sm:table-cell">
                    {t('leaderboard.col.pillars')}
                  </th>
                  {PILLAR_ORDER.map((pillarId) => {
                    const p = pillarMap[pillarId];
                    if (!p) return null;
                    const pLabel = getPillarLabel(pillarId);
                    return (
                      <th
                        key={pillarId}
                        className="py-2.5 px-2 text-right hidden xl:table-cell whitespace-nowrap"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(pillarId)}
                          className="inline-flex items-center gap-1 hover:text-ink transition-colors font-medium"
                          title={pLabel.title}
                        >
                          <span
                            className="inline-block w-2 h-2"
                            style={{ backgroundColor: p.color }}
                          />
                          <span>{pLabel.shortTitle}</span>
                          {renderSortIcon(pillarId)}
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-2.5 px-2 text-right w-28">
                    <button
                      type="button"
                      onClick={() => handleSort('coverage')}
                      className="hover:text-ink transition-colors font-medium"
                    >
                      {t('leaderboard.col.coverage')}
                      {renderSortIcon('coverage')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-2 pr-4 text-right w-24">
                    {t('leaderboard.col.compare')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule/75 text-sm">
                {visibleCountries.map((country) => {
                  const isSelected = country.iso3 === selectedIso3;
                  const isPinned = pinnedSet.has(country.iso3);
                  const pinDisabled = !isPinned && pinnedIso3s.length >= 3;

                  return (
                    <tr
                      key={country.iso3}
                      onClick={() => onSelectCountry(country.iso3)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-paper' : 'hover:bg-paper/60'
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-slate-muted tabular-nums">
                        {country.rank !== null ? `#${country.rank}` : '—'}
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-medium text-ink leading-snug">{country.name}</div>
                        <div className="text-[11px] text-slate-muted leading-tight">
                          {country.subregion}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatScore(country.compositeScore)}
                      </td>
                      <td className="py-2.5 px-3 hidden sm:table-cell">
                        <div
                          className="w-full max-w-[160px] h-2 bg-paper border border-rule/60 flex overflow-hidden"
                          title={PILLAR_ORDER.map((pid) => {
                            const pLabel = getPillarLabel(pid);
                            const sc = country.pillars[pid]?.score;
                            return `${pLabel.shortTitle}: ${formatScore(sc)}`;
                          }).join(' | ')}
                        >
                          {PILLAR_ORDER.map((pid) => {
                            const p = pillarMap[pid];
                            const ps = country.pillars[pid];
                            if (!p || !ps || ps.contribution <= 0) return null;
                            return (
                              <div
                                key={pid}
                                style={{
                                  width: `${Math.max(0, Math.min(100, ps.contribution))}%`,
                                  backgroundColor: p.color,
                                }}
                                className="h-full border-r border-sheet/40 last:border-r-0"
                              />
                            );
                          })}
                        </div>
                      </td>
                      {PILLAR_ORDER.map((pid) => (
                        <td
                          key={pid}
                          className="py-2.5 px-2 text-right font-mono text-xs text-slate-muted tabular-nums hidden xl:table-cell"
                        >
                          {formatScore(country.pillars[pid]?.score)}
                        </td>
                      ))}
                      <td className="py-2.5 px-2 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-mono tabular-nums border ${confidenceStyle(country.confidence)}`}
                        >
                          <span>{formatCoverage(country.coverage)}</span>
                          <span className="font-sans font-medium">
                            {getConfidenceLabel(country.confidence, true)}
                          </span>
                        </span>
                      </td>
                      <td
                        className="py-2.5 pl-2 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={pinDisabled}
                          onClick={() => onTogglePin(country.iso3)}
                          aria-pressed={isPinned}
                          title={
                            isPinned
                              ? t('leaderboard.unpin')
                              : pinDisabled
                                ? t('leaderboard.maxPinned')
                                : t('leaderboard.pin')
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                            isPinned
                              ? 'bg-vermilion text-white border-vermilion'
                              : 'bg-sheet text-ink border-rule hover:border-ink/50 disabled:opacity-40 disabled:cursor-not-allowed'
                          }`}
                        >
                          {isPinned ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{t('leaderboard.pinned')}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>{t('leaderboard.col.compare')}</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {sortedCountries.length > DEFAULT_VISIBLE && (
            <div className="px-4 py-3 border-t border-rule bg-paper/40 flex items-center justify-between">
              <span className="text-xs text-slate-muted font-mono tabular-nums">
                {visibleCountries.length} / {sortedCountries.length}
              </span>
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs font-medium text-ink hover:text-vermilion transition-colors underline underline-offset-4"
              >
                {showAll
                  ? t('leaderboard.showTop', { count: DEFAULT_VISIBLE })
                  : t('leaderboard.showAll', { count: sortedCountries.length })}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
