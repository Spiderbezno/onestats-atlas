import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PillarId, RegionId, ScoringDirection } from '../data/types';
import type { ConfidenceTier, PresetId } from '../engine/types';
import {
  LOCALE_STORAGE_KEY,
  getConfidenceLabel,
  getDirectionLabel,
  getIndicatorLabel,
  getPillarLabel,
  getPresetLabel,
  getRegionLabel,
  resolveInitialLocale,
  translate,
} from './helpers';
import type { IndicatorLabelInput } from './helpers';
import type {
  IndicatorLabelSet,
  Locale,
  PillarLabelSet,
  PresetLabelSet,
  TranslationKey,
  TranslationParams,
} from './types';

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
  getPillarLabel: (pillarId: PillarId) => PillarLabelSet;
  getPresetLabel: (presetId: PresetId | 'custom') => PresetLabelSet;
  getIndicatorLabel: (indicator: IndicatorLabelInput) => IndicatorLabelSet;
  getRegionLabel: (region: RegionId | 'Global' | string) => string;
  getConfidenceLabel: (confidence: ConfidenceTier, short?: boolean) => string;
  getDirectionLabel: (direction: ScoringDirection) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export interface I18nProviderProps {
  children: React.ReactNode;
  initialLocale?: Locale;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({
  children,
  initialLocale,
}) => {
  const [locale, setLocaleState] = useState<Locale>(
    () => initialLocale ?? resolveInitialLocale()
  );

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      } catch {
        // Ignore storage write failures
      }
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'en' ? 'es' : 'en');
  }, [locale, setLocale]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
      } catch {
        // Ignore storage write failures
      }
    }
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: (key, params) => translate(locale, key, params),
      getPillarLabel: (pillarId) => getPillarLabel(pillarId, locale),
      getPresetLabel: (presetId) => getPresetLabel(presetId, locale),
      getIndicatorLabel: (indicator) => getIndicatorLabel(indicator, locale),
      getRegionLabel: (region) => getRegionLabel(region, locale),
      getConfidenceLabel: (confidence, short) =>
        getConfidenceLabel(confidence, locale, short),
      getDirectionLabel: (direction) => getDirectionLabel(direction, locale),
    }),
    [locale, setLocale, toggleLocale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
