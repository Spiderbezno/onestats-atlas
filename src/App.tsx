import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, Search, X } from 'lucide-react';
import {
  REGIONS,
  fetchDatasetBundle,
  mergeCustomIndicators,
  type CustomIndicatorItem,
  type DatasetBundle,
  type PillarId,
  type RegionId,
} from './data';
import {
  compareCountries,
  createConfigFromPreset,
  deserializeConfigFromQuery,
  detectPresetId,
  scoreDataset,
  serializeConfigToQuery,
  type PresetId,
  type ScoringConfig,
} from './engine';
import { downloadBlobAsPng, renderTop3CardPng } from './export';
import { useI18n } from './i18n';
import { CompareModal, CompareTray } from './components/CompareDrawer';
import { CountryDossierDrawer } from './components/CountryDossierDrawer';
import { DailyGameView } from './components/DailyGameView';
import { formatFetchTimestamp } from './components/format';
import { IndicatorSearchModal } from './components/IndicatorSearchModal';
import { LeaderboardTable } from './components/LeaderboardTable';
import { Masthead, type AppViewMode } from './components/Masthead';
import { WeightStudio } from './components/WeightStudio';
import { WorldChoroplethMap, type MapCountryDatum } from './components/WorldChoroplethMap';

const REGION_OPTIONS: ReadonlyArray<RegionId | 'Global'> = ['Global', ...REGIONS];

function getInitialConfig(): ScoringConfig {
  const fallback = createConfigFromPreset('balanced');
  if (typeof window === 'undefined') return fallback;
  return deserializeConfigFromQuery(window.location.search, fallback);
}

export const App: React.FC = () => {
  const { locale, t, getPillarLabel, getRegionLabel } = useI18n();

  const [baseDataset, setBaseDataset] = useState<DatasetBundle | null>(null);
  const [customIndicators, setCustomIndicators] = useState<CustomIndicatorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isExportingTop3, setIsExportingTop3] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeMode, setActiveMode] = useState<AppViewMode>('atlas');
  const [config, setConfig] = useState<ScoringConfig>(getInitialConfig);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIso3, setSelectedIso3] = useState<string | null>(null);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const loadData = useCallback(async (refresh = false, signal?: AbortSignal) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      const bundle = await fetchDatasetBundle({ refresh, signal });
      setBaseDataset(bundle);
    } catch (err) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : 'Unable to load OneStats dataset.');
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(false, controller.signal);
    return () => controller.abort();
  }, [loadData]);

  // Merge user-added custom OneStats indicators into active dataset
  const dataset = useMemo(() => {
    if (!baseDataset) return null;
    if (customIndicators.length === 0) return baseDataset;
    return mergeCustomIndicators(baseDataset, customIndicators);
  }, [baseDataset, customIndicators]);

  const existingIndicatorIds = useMemo(() => {
    if (!dataset) return new Set<string>();
    return new Set(dataset.indicators.map((ind) => ind.id));
  }, [dataset]);

  // Keep browser URL synchronized with active ScoringConfig & locale
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const qs = serializeConfigToQuery(config);
    const params = new URLSearchParams(qs);
    if (locale !== 'en') {
      params.set('lang', locale);
    }
    const finalQs = params.toString();
    const nextUrl = `${window.location.pathname}${finalQs ? `?${finalQs}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [config, locale]);

  // Keep document title and meta description aligned with active locale and mode
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isEs = locale === 'es';
    const title =
      activeMode === 'game'
        ? isEs
          ? 'Desafío Diario — OneStats Atlas'
          : 'Daily Data Challenge — OneStats Atlas'
        : isEs
          ? 'OneStats Atlas — Comparador Global de Países, Inversión y Clima 2040'
          : 'OneStats Atlas — Global Relocation, Investment & Climate 2040 Comparator';
    const description =
      activeMode === 'game'
        ? isEs
          ? 'Pon a prueba tu intuición global con datos reales de OneStats: Mayor o Menor y Misterio de Curvas diarios.'
          : 'Test your global intuition against real OneStats data: Daily Higher/Lower and Curve Mystery challenges.'
        : isEs
          ? 'Compara 199 países con datos en vivo del Banco Mundial, FMI, proyecciones climáticas 2040 y Ember. Personaliza pesos y juega el Desafío Diario.'
          : 'Compare 199 countries using live World Bank, IMF, CCKP 2040 climate, and Ember data. Build custom weight rankings and play the Daily Data Challenge.';

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', description);
    }
  }, [locale, activeMode]);

  // Deterministic live scoring (<5ms for 194 countries)
  const scoringResult = useMemo(() => {
    if (!dataset) return null;
    return scoreDataset(dataset, config);
  }, [dataset, config]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  // Filtered leaderboard countries (respecting region, minCoverage, and search box)
  const filteredLeaderboard = useMemo(() => {
    if (!scoringResult) return [];
    if (!normalizedSearch) return scoringResult.rankedCountries;
    return scoringResult.rankedCountries.filter(
      (c) =>
        c.name.toLowerCase().includes(normalizedSearch) ||
        c.iso3.toLowerCase().includes(normalizedSearch) ||
        c.subregion.toLowerCase().includes(normalizedSearch)
    );
  }, [scoringResult, normalizedSearch]);

  // Map data keyed by ISO3 for crisp O(1) polygon coloring
  const mapDataByIso3 = useMemo(() => {
    const out: Record<string, MapCountryDatum> = {};
    if (!scoringResult) return out;

    for (const c of scoringResult.allCountries) {
      const matchesRegion =
        config.regionFilter === 'Global' || c.region === config.regionFilter;
      const matchesSearch =
        !normalizedSearch ||
        c.name.toLowerCase().includes(normalizedSearch) ||
        c.iso3.toLowerCase().includes(normalizedSearch) ||
        c.subregion.toLowerCase().includes(normalizedSearch);

      out[c.iso3] = {
        iso3: c.iso3,
        name: c.name,
        region: c.region,
        rank: c.rank ?? c.globalRank,
        score: c.compositeScore,
        coverage: c.coverage,
        confidence: c.confidence,
        topStrengthLabel: c.topStrength
          ? getPillarLabel(c.topStrength.pillarId).shortTitle
          : null,
        meetsCoverage: c.meetsMinCoverage,
        matchesRegion,
        matchesSearch,
      };
    }
    return out;
  }, [scoringResult, config.regionFilter, normalizedSearch, getPillarLabel]);

  const pinnedCountryScores = useMemo(() => {
    if (!scoringResult) return [];
    return config.pinnedCountries
      .map((iso3) => scoringResult.byIso3[iso3])
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [scoringResult, config.pinnedCountries]);

  const comparison = useMemo(() => {
    if (!scoringResult || !dataset || config.pinnedCountries.length < 2) return null;
    return compareCountries(scoringResult, dataset, config.pinnedCountries);
  }, [scoringResult, dataset, config.pinnedCountries]);

  const selectedCountry = useMemo(() => {
    if (!scoringResult || !selectedIso3) return null;
    return scoringResult.byIso3[selectedIso3] ?? null;
  }, [scoringResult, selectedIso3]);

  // Handlers
  const handleSelectPreset = useCallback((presetId: PresetId) => {
    setConfig((prev) =>
      createConfigFromPreset(presetId, {
        regionFilter: prev.regionFilter,
        pinnedCountries: prev.pinnedCountries,
      })
    );
  }, []);

  const handleChangePillarWeight = useCallback((pillarId: PillarId, value: number) => {
    setConfig((prev) => {
      const nextWeights = { ...prev.pillarWeights, [pillarId]: value };
      return {
        ...prev,
        pillarWeights: nextWeights,
        presetId: detectPresetId(nextWeights),
      };
    });
  }, []);

  const handleChangeIndicatorWeight = useCallback((indicatorId: string, value: number) => {
    setConfig((prev) => ({
      ...prev,
      presetId: 'custom',
      indicatorWeights: {
        ...(prev.indicatorWeights ?? {}),
        [indicatorId]: value,
      },
    }));
  }, []);

  const handleChangeIdealTemp = useCallback((idealTemp: number) => {
    setConfig((prev) => ({ ...prev, idealTemp }));
  }, []);

  const handleChangeMinCoverage = useCallback((minCoverage: number) => {
    setConfig((prev) => ({ ...prev, minCoverage }));
  }, []);

  const handleResetWeights = useCallback(() => {
    setConfig((prev) =>
      createConfigFromPreset('balanced', {
        regionFilter: prev.regionFilter,
        pinnedCountries: prev.pinnedCountries,
      })
    );
  }, []);

  const handleRegionChange = useCallback((regionFilter: RegionId | 'Global') => {
    setConfig((prev) => ({ ...prev, regionFilter }));
  }, []);

  const handleTogglePin = useCallback((iso3: string) => {
    setConfig((prev) => {
      const exists = prev.pinnedCountries.includes(iso3);
      if (exists) {
        const next = prev.pinnedCountries.filter((c) => c !== iso3);
        if (next.length < 2) {
          setCompareModalOpen(false);
        }
        return { ...prev, pinnedCountries: next };
      }
      if (prev.pinnedCountries.length >= 3) {
        return prev;
      }
      return { ...prev, pinnedCountries: [...prev.pinnedCountries, iso3] };
    });
  }, []);

  const handleClearPins = useCallback(() => {
    setCompareModalOpen(false);
    setConfig((prev) => ({ ...prev, pinnedCountries: [] }));
  }, []);

  const handleAddCustomIndicator = useCallback((item: CustomIndicatorItem) => {
    setCustomIndicators((prev) => {
      const filtered = prev.filter((existing) => existing.definition.id !== item.definition.id);
      return [...filtered, item];
    });
  }, []);

  const handleRemoveCustomIndicator = useCallback((indicatorId: string) => {
    setCustomIndicators((prev) => prev.filter((item) => item.definition.id !== indicatorId));
  }, []);

  const handleShareIndex = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    const qs = serializeConfigToQuery(config);
    const params = new URLSearchParams(qs);
    if (locale !== 'en') params.set('lang', locale);
    const finalQs = params.toString();
    const shareUrl = `${window.location.origin}${window.location.pathname}${finalQs ? `?${finalQs}` : ''}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }, [config, locale]);

  const handleExportTop3Png = useCallback(async () => {
    if (!dataset || !scoringResult || isExportingTop3) return;
    try {
      setIsExportingTop3(true);
      const blob = await renderTop3CardPng({
        countries: filteredLeaderboard,
        config,
        locale,
        eligibleCount: scoringResult.summary.eligibleCountries,
        indicatorCount: dataset.indicators.length,
      });
      const regionSlug = config.regionFilter.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadBlobAsPng(blob, `onestats-atlas-top3-${config.presetId}-${regionSlug}.png`);
    } finally {
      setIsExportingTop3(false);
    }
  }, [dataset, scoringResult, isExportingTop3, filteredLeaderboard, config, locale]);

  const handleInspectCountryFromGame = useCallback((iso3: string) => {
    setActiveMode('atlas');
    setSelectedIso3(iso3);
  }, []);

  const topCountry = filteredLeaderboard[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Masthead
        dataset={dataset}
        eligibleCount={scoringResult?.summary.eligibleCountries ?? 0}
        totalCount={scoringResult?.summary.totalCountries ?? 0}
        isRefreshing={isRefreshing}
        isExportingTop3={isExportingTop3}
        activeMode={activeMode}
        onChangeMode={setActiveMode}
        onRefresh={() => loadData(true)}
        onShareIndex={handleShareIndex}
        onExportTop3Png={handleExportTop3Png}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">
        {loading && !dataset ? (
          <div className="bg-sheet border border-rule p-12 text-center">
            <p className="font-serif text-xl text-ink">{t('common.loading')}</p>
            <p className="mt-1.5 text-xs text-slate-muted">{t('common.footerAttribution')}</p>
          </div>
        ) : error && !dataset ? (
          <div className="bg-sheet border border-vermilion/50 p-8 max-w-xl mx-auto">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-vermilion shrink-0 mt-0.5" />
              <div>
                <h2 className="font-serif text-lg font-medium text-ink">
                  {t('common.errorLoad')}
                </h2>
                <p className="mt-1 text-xs text-slate-muted">{error}</p>
                <button
                  type="button"
                  onClick={() => loadData(true)}
                  className="mt-4 px-3.5 py-1.5 text-xs font-medium bg-ink text-paper hover:bg-vermilion transition-colors"
                >
                  {t('common.retry')}
                </button>
              </div>
            </div>
          </div>
        ) : dataset && scoringResult ? (
          activeMode === 'game' ? (
            <DailyGameView
              dataset={dataset}
              onInspectCountryInAtlas={handleInspectCountryFromGame}
              onBackToAtlas={() => setActiveMode('atlas')}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
              {/* Left Rail: Weight Studio & Presets */}
              <div className="lg:sticky lg:top-5">
                <WeightStudio
                  config={config}
                  pillars={dataset.pillars}
                  indicators={dataset.indicators}
                  customIndicators={customIndicators}
                  eligibleCount={scoringResult.summary.eligibleCountries}
                  totalCount={scoringResult.summary.totalCountries}
                  onSelectPreset={handleSelectPreset}
                  onChangePillarWeight={handleChangePillarWeight}
                  onChangeIndicatorWeight={handleChangeIndicatorWeight}
                  onChangeIdealTemp={handleChangeIdealTemp}
                  onChangeMinCoverage={handleChangeMinCoverage}
                  onResetWeights={handleResetWeights}
                  onOpenSearchModal={() => setSearchModalOpen(true)}
                  onRemoveCustomIndicator={handleRemoveCustomIndicator}
                />
              </div>

              {/* Right Main Desk: Filter Bar + World Choropleth Anchor + Leaderboard Ledger */}
              <div className="min-w-0 space-y-6">
                {/* Region Filter Pills + Search Box */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rule">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label={t('studio.regionFilter')}
                  >
                    {REGION_OPTIONS.map((region) => {
                      const active = config.regionFilter === region;
                      return (
                        <button
                          key={region}
                          type="button"
                          onClick={() => handleRegionChange(region)}
                          aria-pressed={active}
                          className={`px-3 py-1 text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-ink text-paper border-ink'
                              : 'bg-sheet text-slate-muted border-rule hover:text-ink hover:border-ink/40'
                          }`}
                        >
                          {getRegionLabel(region)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('leaderboard.searchPlaceholder')}
                      aria-label={t('leaderboard.searchPlaceholder')}
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-sheet border border-rule text-ink placeholder:text-slate-muted focus:outline-none focus:border-ink transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label={t('common.close')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Editorial Summary Ribbon */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-rule border border-rule">
                  <div className="bg-sheet px-4 py-3">
                    <div className="text-[11px] text-slate-muted">{t('compare.overallLeader')}</div>
                    <div className="mt-0.5 font-serif text-base font-medium text-ink truncate">
                      {topCountry ? (
                        <button
                          type="button"
                          onClick={() => setSelectedIso3(topCountry.iso3)}
                          className="hover:text-vermilion transition-colors text-left"
                        >
                          {topCountry.name}
                        </button>
                      ) : (
                        '—'
                      )}
                    </div>
                  </div>
                  <div className="bg-sheet px-4 py-3">
                    <div className="text-[11px] text-slate-muted">
                      {t('dossier.compositeScore')} (#1)
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-vermilion tabular-nums">
                      {topCountry?.compositeScore !== null &&
                      topCountry?.compositeScore !== undefined
                        ? topCountry.compositeScore.toFixed(1)
                        : '—'}
                    </div>
                  </div>
                  <div className="bg-sheet px-4 py-3">
                    <div className="text-[11px] text-slate-muted">
                      {t('leaderboard.medianScore', { score: '' }).replace(/:\s*$/, '')}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                      {scoringResult.summary.medianCompositeScore !== null
                        ? scoringResult.summary.medianCompositeScore.toFixed(1)
                        : '—'}
                    </div>
                  </div>
                  <div className="bg-sheet px-4 py-3">
                    <div className="text-[11px] text-slate-muted">
                      {t('leaderboard.avgCoverage', { pct: '' }).replace(/:\s*$/, '')}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                      {Math.round(scoringResult.summary.averageCoverage)}%
                    </div>
                  </div>
                </div>

                {/* Primary Visual Anchor: Interactive World Choropleth Map */}
                <WorldChoroplethMap
                  dataByIso3={mapDataByIso3}
                  selectedIso3={selectedIso3}
                  pinnedIso3s={config.pinnedCountries}
                  onSelectCountry={(iso3) => setSelectedIso3(iso3)}
                  onTogglePin={handleTogglePin}
                />

                {/* Ranked Leaderboard Ledger */}
                <LeaderboardTable
                  countries={filteredLeaderboard}
                  pillars={dataset.pillars}
                  selectedIso3={selectedIso3}
                  pinnedIso3s={config.pinnedCountries}
                  onSelectCountry={(iso3) => setSelectedIso3(iso3)}
                  onTogglePin={handleTogglePin}
                />
              </div>
            </div>
          )
        ) : null}
      </main>

      {/* Explicit Data Provenance Footer */}
      <footer className="border-t border-rule bg-sheet/80">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-muted">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{t('common.footerAttribution')}</span>
            <a
              href="https://onestats.org/docs"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-ink hover:text-vermilion underline underline-offset-2"
            >
              <span>onestats.org</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          {dataset && (
            <div className="font-mono text-[11px] tabular-nums shrink-0">
              {formatFetchTimestamp(dataset.fetchedAt)}
            </div>
          )}
        </div>
      </footer>

      {/* Country Deep-Dive Dossier Drawer */}
      {dataset && activeMode === 'atlas' && (
        <CountryDossierDrawer
          country={selectedCountry}
          pillars={dataset.pillars}
          indicators={dataset.indicators}
          isPinned={selectedCountry ? config.pinnedCountries.includes(selectedCountry.iso3) : false}
          canPinMore={config.pinnedCountries.length < 3}
          onClose={() => setSelectedIso3(null)}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Pinned Countries Sticky Comparison Tray */}
      {activeMode === 'atlas' && (
        <CompareTray
          pinnedCountries={pinnedCountryScores}
          onRemovePin={handleTogglePin}
          onClearPins={handleClearPins}
          onOpenCompare={() => setCompareModalOpen(true)}
        />
      )}

      {/* Head-to-Head Comparison Matrix Modal */}
      {dataset && (
        <CompareModal
          open={compareModalOpen}
          comparison={comparison}
          config={config}
          pillars={dataset.pillars}
          onClose={() => setCompareModalOpen(false)}
          onRemovePin={handleTogglePin}
          onInspectCountry={(iso3) => setSelectedIso3(iso3)}
        />
      )}

      {/* Custom OneStats Indicator Search Modal */}
      {dataset && (
        <IndicatorSearchModal
          open={searchModalOpen}
          pillars={dataset.pillars}
          existingIndicatorIds={existingIndicatorIds}
          onClose={() => setSearchModalOpen(false)}
          onAddIndicator={handleAddCustomIndicator}
        />
      )}
    </div>
  );
};

export default App;
