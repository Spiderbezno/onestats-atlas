import { describe, expect, it } from 'vitest';
import { INDICATORS } from '../../src/data/indicators';
import { PILLARS } from '../../src/data/pillars';
import type { RegionId } from '../../src/data/types';
import { PRESET_PROFILES } from '../../src/engine/presets';
import {
  LOCALE_STORAGE_KEY,
  en,
  es,
  getConfidenceLabel,
  getDirectionLabel,
  getIndicatorLabel,
  getPillarLabel,
  getPresetLabel,
  getRegionLabel,
  resolveInitialLocale,
  translate,
} from '../../src/i18n';

function extractPlaceholders(value: string): string[] {
  const matches = value.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return [...new Set(matches)].sort();
}

describe('i18n dictionaries & key parity', () => {
  it('has 100% key parity between en and es with non-empty strings', () => {
    const enKeys = Object.keys(en).sort();
    const esKeys = Object.keys(es).sort();

    expect(esKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(100);

    for (const key of enKeys) {
      const k = key as keyof typeof en;
      expect(en[k].trim().length, `en["${k}"] should be non-empty`).toBeGreaterThan(0);
      expect(es[k].trim().length, `es["${k}"] should be non-empty`).toBeGreaterThan(0);
    }
  });

  it('preserves identical interpolation placeholders between en and es', () => {
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      const enTokens = extractPlaceholders(en[key]);
      const esTokens = extractPlaceholders(es[key]);
      expect(esTokens, `placeholder mismatch on key "${key}"`).toEqual(enTokens);
    }
  });

  it('interpolates parameters cleanly in EN and ES', () => {
    expect(
      translate('en', 'masthead.nationsRanked', { eligible: 142, total: 195 })
    ).toBe('142 of 195 nations ranked');
    expect(
      translate('es', 'masthead.nationsRanked', { eligible: 142, total: 195 })
    ).toBe('142 de 195 países clasificados');

    expect(translate('en', 'game.round', { current: 2, total: 5 })).toBe(
      'Round 2 of 5'
    );
    expect(translate('es', 'game.round', { current: 2, total: 5 })).toBe(
      'Ronda 2 de 5'
    );
  });

  it('leaves missing placeholder tokens intact rather than crashing', () => {
    expect(translate('en', 'game.round', { current: 1 })).toBe('Round 1 of {total}');
  });
});

describe('resolveInitialLocale', () => {
  const makeStorage = (val: string | null) => ({
    getItem: (key: string) => (key === LOCALE_STORAGE_KEY ? val : null),
  });

  it('prefers ?lang query param over localStorage', () => {
    expect(resolveInitialLocale('?lang=es', makeStorage('en'))).toBe('es');
    expect(resolveInitialLocale('?preset=balanced&lang=en', makeStorage('es'))).toBe(
      'en'
    );
  });

  it('falls back to localStorage when ?lang is absent or invalid', () => {
    expect(resolveInitialLocale('', makeStorage('es'))).toBe('es');
    expect(resolveInitialLocale('?lang=fr', makeStorage('es'))).toBe('es');
  });

  it('defaults to en when neither query nor storage has a valid locale', () => {
    expect(resolveInitialLocale('', makeStorage(null))).toBe('en');
    expect(resolveInitialLocale('?lang=de', makeStorage('pt'))).toBe('en');
  });
});

describe('domain translation helpers', () => {
  it('translates all 5 pillars in EN and ES', () => {
    for (const pillar of PILLARS) {
      const enLabel = getPillarLabel(pillar.id, 'en');
      const esLabel = getPillarLabel(pillar.id, 'es');

      expect(enLabel.title).toBe(pillar.title);
      expect(enLabel.shortTitle).toBe(pillar.shortTitle);
      expect(esLabel.title.length).toBeGreaterThan(0);
      expect(esLabel.shortTitle.length).toBeGreaterThan(0);
      expect(esLabel.description.length).toBeGreaterThan(0);
    }
    expect(getPillarLabel('quality_of_life', 'es').shortTitle).toBe('Calidad de Vida');
    expect(getPillarLabel('climate', 'es').shortTitle).toBe('Clima 2040');
  });

  it('translates all 5 presets plus custom in EN and ES', () => {
    for (const preset of PRESET_PROFILES) {
      const enLabel = getPresetLabel(preset.id, 'en');
      const esLabel = getPresetLabel(preset.id, 'es');

      expect(enLabel.name).toBe(preset.name);
      expect(esLabel.name.length).toBeGreaterThan(0);
      expect(esLabel.tagline.length).toBeGreaterThan(0);
      expect(esLabel.description.length).toBeGreaterThan(0);
    }

    expect(getPresetLabel('digital_nomad', 'es').name).toBe('Nómada Digital');
    expect(getPresetLabel('custom', 'en').name).toBe('Custom Index');
    expect(getPresetLabel('custom', 'es').name).toBe('Índice Personalizado');
  });

  it('translates all 17 built-in indicators in EN and ES and falls back for custom indicators', () => {
    expect(INDICATORS).toHaveLength(17);

    for (const indicator of INDICATORS) {
      const enLabel = getIndicatorLabel(indicator, 'en');
      const esLabel = getIndicatorLabel(indicator, 'es');
      const esById = getIndicatorLabel(indicator.id, 'es');

      expect(enLabel.title).toBe(indicator.title);
      expect(esLabel.title).toBe(esById.title);
      expect(esLabel.title.length).toBeGreaterThan(0);
      expect(esLabel.shortTitle.length).toBeGreaterThan(0);
      expect(esLabel.description.length).toBeGreaterThan(0);
    }

    expect(getIndicatorLabel('wb:NY.GDP.PCAP.PP.CD', 'es').title).toBe(
      'PIB per cápita (PPA)'
    );

    const customIndicator = {
      id: 'ember:solar.share',
      title: 'Solar Electricity Share',
      shortTitle: 'Solar Share',
      description: 'Percentage of electricity generated from solar PV.',
    };
    const customEs = getIndicatorLabel(customIndicator, 'es');
    expect(customEs.title).toBe('Solar Electricity Share');
    expect(customEs.shortTitle).toBe('Solar Share');
  });

  it('translates all region names, confidence tiers, and scoring directions', () => {
    const regions: Array<RegionId | 'Global'> = [
      'Global',
      'Europe',
      'Americas',
      'Asia-Pacific',
      'Africa',
      'MENA',
    ];
    for (const r of regions) {
      expect(getRegionLabel(r, 'en').length).toBeGreaterThan(0);
      expect(getRegionLabel(r, 'es').length).toBeGreaterThan(0);
    }
    expect(getRegionLabel('Europe', 'es')).toBe('Europa');
    expect(getRegionLabel('Americas', 'es')).toBe('América');
    expect(getRegionLabel('MENA', 'es')).toBe('Medio Oriente y Norte de África');

    expect(getConfidenceLabel('High', 'es')).toBe('Confianza alta');
    expect(getConfidenceLabel('Medium', 'es', true)).toBe('Media');
    expect(getDirectionLabel('higher_is_better', 'es')).toBe('Mayor es mejor');
    expect(getDirectionLabel('lower_is_better', 'es')).toBe('Menor es mejor');
  });
});
