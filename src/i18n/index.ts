export { en } from './en';
export { es } from './es';
export {
  DICTIONARIES,
  LOCALE_STORAGE_KEY,
  getConfidenceLabel,
  getDirectionLabel,
  getIndicatorLabel,
  getPillarLabel,
  getPresetLabel,
  getRegionLabel,
  isLocale,
  resolveInitialLocale,
  translate,
} from './helpers';
export type { IndicatorLabelInput } from './helpers';
export { I18nProvider, useI18n } from './context';
export type { I18nContextValue, I18nProviderProps } from './context';
export type {
  IndicatorLabelSet,
  Locale,
  PillarLabelSet,
  PresetLabelSet,
  TranslationDictionary,
  TranslationKey,
  TranslationParams,
} from './types';
