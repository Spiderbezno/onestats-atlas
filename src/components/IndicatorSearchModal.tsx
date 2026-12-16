import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, Plus, Search, X } from 'lucide-react';
import {
  fetchCustomIndicator,
  searchOneStatsIndicators,
  type CustomIndicatorItem,
  type OneStatsSearchResult,
  type PillarDefinition,
  type PillarId,
  type ScoringDirection,
} from '../data';
import { PILLAR_ORDER } from '../engine';
import { useI18n } from '../i18n';

interface IndicatorSearchModalProps {
  open: boolean;
  pillars: PillarDefinition[];
  existingIndicatorIds: ReadonlySet<string>;
  onClose: () => void;
  onAddIndicator: (item: CustomIndicatorItem) => void;
}

const DIRECTION_OPTIONS: ReadonlyArray<Extract<ScoringDirection, 'higher_is_better' | 'lower_is_better'>> = [
  'higher_is_better',
  'lower_is_better',
];

export const IndicatorSearchModal: React.FC<IndicatorSearchModalProps> = ({
  open,
  pillars,
  existingIndicatorIds,
  onClose,
  onAddIndicator,
}) => {
  const { t, getPillarLabel, getDirectionLabel } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<OneStatsSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedPillar, setSelectedPillar] = useState<PillarId>('macro');
  const [selectedDirection, setSelectedDirection] =
    useState<Extract<ScoringDirection, 'higher_is_better' | 'lower_is_better'>>('higher_is_better');

  const [addingId, setAddingId] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [justAddedIds, setJustAddedIds] = useState<Set<string>>(new Set());

  // Focus input & Escape handler when modal opens
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  // Debounced live search against OneStats
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchError(null);

    const debounceTimer = window.setTimeout(async () => {
      try {
        const hits = await searchOneStatsIndicators(trimmed, {
          limit: 20,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setResults(hits);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearchError(t('searchModal.errorSearch'));
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 280);

    return () => {
      window.clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [open, query, t]);

  if (!open) return null;

  const handleAdd = async (hit: OneStatsSearchResult) => {
    if (addingId) return;
    setAddingId(hit.id);
    setAddError(null);
    try {
      const item = await fetchCustomIndicator(hit.id, {
        pillar: selectedPillar,
        direction: selectedDirection,
        title: hit.name,
        unit: hit.unit || undefined,
        source: hit.source || undefined,
        description: hit.topic || undefined,
      });
      onAddIndicator(item);
      setJustAddedIds((prev) => {
        const next = new Set(prev);
        next.add(hit.id);
        return next;
      });
    } catch (err) {
      setAddError(err instanceof Error ? err.message : t('searchModal.errorFetch'));
    } finally {
      setAddingId(null);
    }
  };

  const pillarColorById = Object.fromEntries(pillars.map((p) => [p.id, p.color])) as Record<
    PillarId,
    string
  >;

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('searchModal.title')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-paper border border-rule shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-sheet border-b border-rule flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink leading-tight">
              {t('searchModal.title')}
            </h2>
            <p className="text-xs text-slate-muted mt-0.5">{t('searchModal.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('searchModal.close')}
            className="p-1.5 text-slate-muted hover:text-ink border border-rule bg-sheet hover:border-ink/40 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input + Pillar & Direction Controls */}
        <div className="px-6 py-4 bg-paper border-b border-rule space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchModal.placeholder')}
              aria-label={t('searchModal.placeholder')}
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-sheet border border-ink/30 text-ink placeholder:text-slate-muted focus:outline-none focus:border-ink transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('common.close')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Target Pillar selector */}
            <div>
              <label
                htmlFor="custom-indicator-pillar"
                className="block text-[11px] font-medium text-slate-muted mb-1"
              >
                {t('searchModal.selectPillar')}
              </label>
              <div className="flex flex-wrap gap-1">
                {PILLAR_ORDER.map((pid) => {
                  const active = selectedPillar === pid;
                  const pLabel = getPillarLabel(pid);
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setSelectedPillar(pid)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-sheet text-ink border-rule hover:border-ink/40'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 shrink-0"
                        style={{ backgroundColor: pillarColorById[pid] ?? '#1E5B63' }}
                      />
                      <span>{pLabel.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scoring Direction selector */}
            <div>
              <span className="block text-[11px] font-medium text-slate-muted mb-1">
                {t('searchModal.selectDirection')}
              </span>
              <div className="inline-flex border border-rule bg-sheet p-0.5">
                {DIRECTION_OPTIONS.map((dir) => {
                  const active = selectedDirection === dir;
                  return (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => setSelectedDirection(dir)}
                      aria-pressed={active}
                      className={`px-3 py-1 text-[11px] font-medium transition-colors ${
                        active ? 'bg-ink text-paper' : 'text-slate-muted hover:text-ink'
                      }`}
                    >
                      {getDirectionLabel(dir)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {addError && (
            <div className="flex items-center gap-2 px-3 py-2 bg-[#FBECE8] border border-[#EBC5BC] text-xs text-[#9B2E19]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{addError}</span>
            </div>
          )}
        </div>

        {/* Results Feed */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {!query.trim() ? (
            <div className="py-12 text-center text-sm text-slate-muted">
              {t('searchModal.emptyQuery')}
            </div>
          ) : isSearching ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-muted">
              <Loader2 className="w-4 h-4 animate-spin text-vermilion" />
              <span>{t('searchModal.searching')}</span>
            </div>
          ) : searchError ? (
            <div className="py-10 text-center text-sm text-vermilion">{searchError}</div>
          ) : results.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-muted">
              {t('searchModal.noResults', { query: query.trim() })}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[11px] font-mono text-slate-muted tabular-nums pb-1">
                {t('searchModal.resultsCount', { count: results.length })}
              </div>
              <div className="bg-sheet border border-rule divide-y divide-rule">
                {results.map((hit) => {
                  const alreadyInAtlas = existingIndicatorIds.has(hit.id);
                  const isAdded = justAddedIds.has(hit.id);
                  const isAdding = addingId === hit.id;
                  const yearSpan =
                    hit.firstYear !== null && hit.lastYear !== null
                      ? `${hit.firstYear}–${hit.lastYear}`
                      : hit.lastYear !== null
                        ? `${hit.lastYear}`
                        : null;

                  return (
                    <div
                      key={hit.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-paper/40 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 bg-paper border border-rule text-ink uppercase">
                            {hit.source || hit.id.split(':')[0]}
                          </span>
                          <span className="font-mono text-[11px] text-slate-muted truncate">
                            {hit.id}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-medium text-ink leading-snug">
                          {hit.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-muted">
                          {hit.unit && <span>{hit.unit}</span>}
                          {hit.topic && <span>{hit.topic}</span>}
                          {yearSpan && <span className="font-mono tabular-nums">{yearSpan}</span>}
                          {hit.seriesCount !== null && (
                            <span className="font-mono tabular-nums">
                              {hit.seriesCount} series
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0">
                        {alreadyInAtlas || isAdded ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#E5F0EE] text-[#175159] border border-[#BBD6D1]">
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {isAdded ? t('searchModal.added') : t('searchModal.alreadyInAtlas')}
                            </span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAdd(hit)}
                            disabled={addingId !== null}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-ink text-paper border border-ink hover:bg-vermilion hover:border-vermilion disabled:opacity-45 transition-colors"
                          >
                            {isAdding ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>{t('searchModal.adding')}</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5" />
                                <span>{t('searchModal.add')}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
