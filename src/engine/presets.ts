import type { PillarId } from '../data/types';
import type { PillarWeights, PresetId, PresetProfile, ScoringConfig } from './types';

export const PILLAR_ORDER: readonly PillarId[] = [
  'macro',
  'quality_of_life',
  'digital',
  'openness',
  'climate',
] as const;

export const PRESET_PROFILES: readonly PresetProfile[] = [
  {
    id: 'balanced',
    name: 'Balanced Global',
    shortName: 'Balanced',
    tagline: 'Equal weight across all five national pillars',
    description:
      'A neutral baseline assigning equal influence to purchasing power, quality of life, digital readiness, economic openness, and 2040 climate resilience.',
    pillarWeights: {
      macro: 20,
      quality_of_life: 20,
      digital: 20,
      openness: 20,
      climate: 20,
    },
    idealTemp: 20,
    minCoverage: 50,
  },
  {
    id: 'digital_nomad',
    name: 'Digital Nomad',
    shortName: 'Digital Nomad',
    tagline: 'Connectivity, livability, and mild climate first',
    description:
      'Prioritizes high-speed digital infrastructure, everyday quality of life, and comfortable year-round climate for location-independent professionals.',
    pillarWeights: {
      macro: 10,
      quality_of_life: 25,
      digital: 35,
      openness: 10,
      climate: 20,
    },
    idealTemp: 22,
    minCoverage: 50,
  },
  {
    id: 'family_stability',
    name: 'Family & Stability',
    shortName: 'Family & Stability',
    tagline: 'Longevity, macro stability, and safe long-term foundations',
    description:
      'Emphasizes healthcare, life expectancy, economic predictability, and moderate temperate living conditions for long-term relocation.',
    pillarWeights: {
      macro: 25,
      quality_of_life: 40,
      digital: 15,
      openness: 5,
      climate: 15,
    },
    idealTemp: 19,
    minCoverage: 55,
  },
  {
    id: 'long_term_investor',
    name: 'Long-Term Investor',
    shortName: 'Investor',
    tagline: 'Economic dynamism, trade openness, and capital depth',
    description:
      'Focuses on macroeconomic fundamentals, foreign investment openness, trade integration, and modern infrastructure for capital allocation.',
    pillarWeights: {
      macro: 35,
      quality_of_life: 10,
      digital: 15,
      openness: 35,
      climate: 5,
    },
    idealTemp: 20,
    minCoverage: 50,
  },
  {
    id: 'climate_2040',
    name: 'Climate Resilience 2040',
    shortName: 'Climate 2040',
    tagline: 'Future-proofed thermal comfort and low heat exposure',
    description:
      'Heavily weights 2040 climate trajectory, thermal comfort, and institutional capacity to adapt over the coming decades.',
    pillarWeights: {
      macro: 10,
      quality_of_life: 25,
      digital: 15,
      openness: 5,
      climate: 45,
    },
    idealTemp: 18,
    minCoverage: 50,
  },
] as const;

export const PRESET_BY_ID: Record<PresetId, PresetProfile> = Object.fromEntries(
  PRESET_PROFILES.map((preset) => [preset.id, preset])
) as Record<PresetId, PresetProfile>;

export function isPresetId(value: string): value is PresetId {
  return Object.prototype.hasOwnProperty.call(PRESET_BY_ID, value);
}

export function createConfigFromPreset(
  presetId: PresetId = 'balanced',
  overrides?: Partial<ScoringConfig>
): ScoringConfig {
  const preset = PRESET_BY_ID[presetId] ?? PRESET_BY_ID.balanced;
  return {
    presetId: preset.id,
    pillarWeights: { ...preset.pillarWeights },
    minCoverage: preset.minCoverage,
    regionFilter: 'Global',
    idealTemp: preset.idealTemp,
    pinnedCountries: [],
    ...overrides,
  };
}

/**
 * Checks whether a given pillar weight map matches one of the curated presets.
 */
export function detectPresetId(pillarWeights: PillarWeights): PresetId | 'custom' {
  for (const preset of PRESET_PROFILES) {
    const matches = PILLAR_ORDER.every(
      (pillar) => Math.abs((pillarWeights[pillar] ?? 0) - preset.pillarWeights[pillar]) < 1e-6
    );
    if (matches) return preset.id;
  }
  return 'custom';
}
