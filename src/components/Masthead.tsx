import React, { useState } from 'react';
import { Check, Compass, Download, Gamepad2, RefreshCw, Share2 } from 'lucide-react';
import type { DatasetBundle } from '../data/types';
import { useI18n } from '../i18n';

export type AppViewMode = 'atlas' | 'game';

interface MastheadProps {
  dataset: DatasetBundle | null;
  eligibleCount: number;
  totalCount: number;
  isRefreshing: boolean;
  isExportingTop3: boolean;
  activeMode: AppViewMode;
  onChangeMode: (mode: AppViewMode) => void;
  onRefresh: () => void;
  onShareIndex: () => Promise<boolean>;
  onExportTop3Png: () => Promise<void>;
}

export const Masthead: React.FC<MastheadProps> = ({
  dataset,
  eligibleCount,
  totalCount,
  isRefreshing,
  isExportingTop3,
  activeMode,
  onChangeMode,
  onRefresh,
  onShareIndex,
  onExportTop3Png,
}) => {
  const { locale, setLocale, t } = useI18n();
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const ok = await onShareIndex();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const sourceLabel =
    dataset?.source === 'onestats-live'
      ? t('masthead.source.live')
      : dataset?.source === 'onestats-cache'
        ? t('masthead.source.cache')
        : dataset
          ? t('masthead.source.snapshot')
          : t('masthead.source.connecting');

  return (
    <header className="border-t-2 border-t-ink border-b border-b-rule bg-paper">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Editorial Title & Mode Switcher */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6 min-w-0">
            <div className="min-w-0">
              <div className="flex items-baseline gap-3 flex-wrap">
                <h1 className="font-serif text-2xl sm:text-[28px] font-medium tracking-[-0.015em] text-ink leading-none">
                  {t('app.title')}
                </h1>
                <span className="text-xs sm:text-sm text-slate-muted font-normal">
                  {t('app.subtitle')}
                </span>
              </div>
              {dataset && (
                <p className="mt-1.5 text-xs text-slate-muted flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#2F7D6D]" />
                    <span>{sourceLabel}</span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {t('masthead.nationsRanked', { eligible: eligibleCount, total: totalCount })}
                  </span>
                  <span className="font-mono tabular-nums">
                    {t('masthead.liveIndicators', { count: dataset.indicators.length })}
                  </span>
                </p>
              )}
            </div>

            {/* Editorial Mode Toggle: Atlas | Daily Game */}
            <nav
              aria-label="Primary mode"
              className="inline-flex items-center border border-rule bg-sheet p-0.5 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeMode('atlas')}
                aria-pressed={activeMode === 'atlas'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeMode === 'atlas'
                    ? 'bg-ink text-paper'
                    : 'text-slate-muted hover:text-ink'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t('nav.atlas')}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('game')}
                aria-pressed={activeMode === 'game'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeMode === 'game'
                    ? 'bg-vermilion text-white'
                    : 'text-slate-muted hover:text-ink'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{t('nav.dailyGame')}</span>
              </button>
            </nav>
          </div>

          {/* Right Utility Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Language Toggle EN / ES */}
            <div
              role="group"
              aria-label={t('masthead.languageLabel')}
              className="inline-flex items-center border border-rule bg-sheet p-0.5"
            >
              <button
                type="button"
                onClick={() => setLocale('en')}
                aria-pressed={locale === 'en'}
                className={`px-2 py-1 text-[11px] font-mono font-medium transition-colors ${
                  locale === 'en'
                    ? 'bg-ink text-paper'
                    : 'text-slate-muted hover:text-ink'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale('es')}
                aria-pressed={locale === 'es'}
                className={`px-2 py-1 text-[11px] font-mono font-medium transition-colors ${
                  locale === 'es'
                    ? 'bg-ink text-paper'
                    : 'text-slate-muted hover:text-ink'
                }`}
              >
                ES
              </button>
            </div>

            {activeMode === 'atlas' && (
              <>
                <button
                  type="button"
                  onClick={onExportTop3Png}
                  disabled={isExportingTop3 || !dataset || eligibleCount === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-sheet border border-rule hover:border-ink/40 disabled:opacity-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {isExportingTop3 ? t('masthead.exporting') : t('masthead.exportTop3')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isRefreshing || !dataset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-sheet border border-rule hover:border-ink/40 disabled:opacity-50 transition-colors"
                  title={t('masthead.refreshTooltip')}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>
                    {isRefreshing ? t('masthead.refreshing') : t('masthead.refresh')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                    copied
                      ? 'bg-[#1E5B63] text-white border-[#1E5B63]'
                      : 'bg-ink text-paper border-ink hover:bg-vermilion hover:border-vermilion'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copied ? t('masthead.linkCopied') : t('masthead.shareIndex')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
