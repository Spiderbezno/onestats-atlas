export type {
  ClimateProjectionDelta,
  ConfidenceTier,
  CountryAdvantage,
  CountryIndicatorScore,
  CountryScore,
  HeadToHeadComparison,
  IndicatorComparisonCell,
  IndicatorComparisonRow,
  IndicatorDistribution,
  IndicatorLookup,
  IndicatorWeights,
  PillarComparisonRow,
  PillarScore,
  PillarWeights,
  PresetId,
  PresetProfile,
  ScoringConfig,
  ScoringResult,
  ScoringSummary,
  TrendAnalysis,
  TrendDirectionStatus,
} from './types';

export {
  clamp,
  computeDistribution,
  computePercentilesFromScores,
  DEFAULT_IDEAL_TEMP,
  DEFAULT_IDEAL_TEMP_HALF_WIDTH,
  normalizeValue,
  quantileSorted,
  resolveTargetRange,
} from './normalize';

export { computeClimateDelta2040, computeTrend } from './trends';

export {
  createConfigFromPreset,
  detectPresetId,
  isPresetId,
  PILLAR_ORDER,
  PRESET_BY_ID,
  PRESET_PROFILES,
} from './presets';

export { getConfidenceTier, scoreDataset } from './score';

export { compareCountries } from './compare';

export { deserializeConfigFromQuery, serializeConfigToQuery } from './urlState';
