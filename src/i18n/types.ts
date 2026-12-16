import type { en } from './en';

export type Locale = 'en' | 'es';

export type TranslationKey = keyof typeof en;

export type TranslationDictionary = Record<TranslationKey, string>;

export type TranslationParams = Record<string, string | number>;

export interface PillarLabelSet {
  title: string;
  shortTitle: string;
  description: string;
}

export interface PresetLabelSet {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
}

export interface IndicatorLabelSet {
  title: string;
  shortTitle: string;
  description: string;
}
