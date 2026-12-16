import { INDICATOR_BY_ID } from '../data/indicators';
import { PILLAR_BY_ID } from '../data/pillars';
import type { IndicatorDefinition, PillarId, RegionId, ScoringDirection } from '../data/types';
import { PRESET_BY_ID } from '../engine/presets';
import type { ConfidenceTier, PresetId } from '../engine/types';
import { en } from './en';
import { es } from './es';
import type {
  IndicatorLabelSet,
  Locale,
  PillarLabelSet,
  PresetLabelSet,
  TranslationDictionary,
  TranslationKey,
  TranslationParams,
} from './types';

export const LOCALE_STORAGE_KEY = 'onestats-atlas-lang';

export const DICTIONARIES: Record<Locale, TranslationDictionary> = {
  en,
  es,
};

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'es';
}

/**
 * Resolve initial locale with precedence:
 * 1. `?lang=en|es` query param
 * 2. persisted `localStorage` entry (`onestats-atlas-lang`)
 * 3. fallback `'en'`
 */
export function resolveInitialLocale(
  search?: string | null,
  storage?: Pick<Storage, 'getItem'> | null
): Locale {
  const queryString =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (queryString) {
    try {
      const params = new URLSearchParams(queryString);
      const fromQuery = params.get('lang')?.trim().toLowerCase();
      if (isLocale(fromQuery)) {
        return fromQuery;
      }
    } catch {
      // Ignore malformed query strings
    }
  }

  const store =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? (() => {
            try {
              return window.localStorage;
            } catch {
              return null;
            }
          })()
        : null;

  if (store) {
    try {
      const saved = store.getItem(LOCALE_STORAGE_KEY)?.trim().toLowerCase();
      if (isLocale(saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors (e.g. privacy mode)
    }
  }

  return 'en';
}

/**
 * Translate a key in the given locale, interpolating `{param}` placeholders.
 */
export function translate(
  locale: Locale,
  key: TranslationKey,
  params?: TranslationParams
): string {
  const dict = DICTIONARIES[locale] ?? en;
  const template = dict[key] ?? en[key] ?? key;
  if (!params) return template;

  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, token: string) => {
    if (Object.prototype.hasOwnProperty.call(params, token)) {
      return String(params[token]);
    }
    return match;
  });
}

export function getPillarLabel(pillarId: PillarId, locale: Locale): PillarLabelSet {
  const dict = DICTIONARIES[locale] ?? en;
  const titleKey = `pillar.${pillarId}.title` as TranslationKey;
  const shortKey = `pillar.${pillarId}.shortTitle` as TranslationKey;
  const descKey = `pillar.${pillarId}.description` as TranslationKey;
  const fallback = PILLAR_BY_ID[pillarId];

  return {
    title: dict[titleKey] ?? fallback?.title ?? pillarId,
    shortTitle: dict[shortKey] ?? fallback?.shortTitle ?? pillarId,
    description: dict[descKey] ?? fallback?.description ?? '',
  };
}

export function getPresetLabel(
  presetId: PresetId | 'custom',
  locale: Locale
): PresetLabelSet {
  const dict = DICTIONARIES[locale] ?? en;
  const nameKey = `preset.${presetId}.name` as TranslationKey;
  const shortKey = `preset.${presetId}.shortName` as TranslationKey;
  const taglineKey = `preset.${presetId}.tagline` as TranslationKey;
  const descKey = `preset.${presetId}.description` as TranslationKey;
  const fallback = presetId !== 'custom' ? PRESET_BY_ID[presetId] : undefined;

  return {
    name: dict[nameKey] ?? fallback?.name ?? presetId,
    shortName: dict[shortKey] ?? fallback?.shortName ?? presetId,
    tagline: dict[taglineKey] ?? fallback?.tagline ?? '',
    description: dict[descKey] ?? fallback?.description ?? '',
  };
}

export type IndicatorLabelInput =
  | string
  | Pick<IndicatorDefinition, 'id' | 'title' | 'shortTitle' | 'description'>;

/**
 * Returns localized `{ title, shortTitle, description }` for any built-in indicator,
 * gracefully falling back to the indicator object's own metadata for custom OneStats indicators.
 */
export function getIndicatorLabel(
  indicator: IndicatorLabelInput,
  locale: Locale
): IndicatorLabelSet {
  const dict = DICTIONARIES[locale] ?? en;
  const id = typeof indicator === 'string' ? indicator : indicator.id;
  const fallbackObj =
    typeof indicator === 'string' ? INDICATOR_BY_ID[id] : indicator;

  const titleKey = `indicator.${id}.title` as TranslationKey;
  const shortKey = `indicator.${id}.shortTitle` as TranslationKey;
  const descKey = `indicator.${id}.description` as TranslationKey;

  return {
    title:
      (dict as Record<string, string>)[titleKey] ??
      fallbackObj?.title ??
      id,
    shortTitle:
      (dict as Record<string, string>)[shortKey] ??
      fallbackObj?.shortTitle ??
      fallbackObj?.title ??
      id,
    description:
      (dict as Record<string, string>)[descKey] ??
      fallbackObj?.description ??
      '',
  };
}

export function getRegionLabel(
  region: RegionId | 'Global' | string,
  locale: Locale
): string {
  const dict = DICTIONARIES[locale] ?? en;
  const key = `region.${region}` as TranslationKey;
  return (dict as Record<string, string>)[key] ?? region;
}

export function getConfidenceLabel(
  confidence: ConfidenceTier,
  locale: Locale,
  short = false
): string {
  const dict = DICTIONARIES[locale] ?? en;
  const key = (
    short ? `confidence.short.${confidence}` : `confidence.${confidence}`
  ) as TranslationKey;
  return dict[key] ?? confidence;
}

export function getDirectionLabel(
  direction: ScoringDirection,
  locale: Locale
): string {
  const dict = DICTIONARIES[locale] ?? en;
  const key = `direction.${direction}` as TranslationKey;
  return dict[key] ?? direction;
}
