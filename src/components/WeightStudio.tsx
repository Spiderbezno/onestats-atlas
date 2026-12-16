import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Thermometer,
  X,
} from 'lucide-react';
import type { CustomIndicatorItem } from '../data';
import type { IndicatorDefinition, PillarDefinition, PillarId } from '../data/types';
import {
  DEFAULT_IDEAL_TEMP_HALF_WIDTH,
  PILLAR_ORDER,
  PRESET_PROFILES,
  type PresetId,
  type ScoringConfig,
} from '../engine';
import { useI18n } from '../i18n';
import { getSourceTag } from './format';

interface WeightStudioProps {
  config: ScoringConfig;
  pillars: PillarDefinition[];
  indicators: IndicatorDefinition[];
  customIndicators: CustomIndicatorItem[];
  eligibleCount: number;
  totalCount: number;
  onSelectPreset: (presetId: PresetId) => void;
  onChangePillarWeight: (pillarId: PillarId, value: number) => void;
  onChangeIndicatorWeight: (indicatorId: string, value: number) => void;
  onChangeIdealTemp: (temp: number) => void;
  onChangeMinCoverage: (coverage: number) => void;
  onResetWeights: () => void;
  onOpenSearchModal: () => void;
  onRemoveCustomIndicator: (indicatorId: string) => void;
}

export const WeightStudio: React.FC<WeightStudioProps> = ({
  config,
  pillars,
  indicators,
  customIndicators,
  eligibleCount,
  totalCount,
  onSelectPreset,
  onChangePillarWeight,
  onChangeIndicatorWeight,
  onChangeIdealTemp,
  onChangeMinCoverage,
  onResetWeights,
  onOpenSearchModal,
  onRemoveCustomIndicator,
}) => {
  const { t, getPillarLabel, getPresetLabel, getIndicatorLabel } = useI18n();
  const [showIndicatorWeights, setShowIndicatorWeights] = useState(false);

  const pillarMap = useMemo(
    () => Object.fromEntries(pillars.map((p) => [p.id, p])) as Record<PillarId, PillarDefinition>,
    [pillars]
  );

  const totalPillarWeight = useMemo(() => {
    return PILLAR_ORDER.reduce((sum, id) => sum + Math.max(0, config.pillarWeights[id] ?? 0), 0);
  }, [config.pillarWeights]);

  const indicatorsByPillar = useMemo(() => {
    const grouped: Record<PillarId, IndicatorDefinition[]> = {
      macro: [],
      quality_of_life: [],
      digital: [],
      openness: [],
      climate: [],
    };
    for (const ind of indicators) {
      grouped[ind.pillar]?.push(ind);
    }
    return grouped;
  }, [indicators]);

  const hasClimateTempIndicator = useMemo(
    () => indicators.some((ind) => ind.isClimateTemp),
    [indicators]
  );

  const activePresetLabel = getPresetLabel(config.presetId);
  const halfWidth = config.idealTempHalfWidth ?? DEFAULT_IDEAL_TEMP_HALF_WIDTH;

  return (
    <aside aria-label={t('studio.title')} className="bg-sheet border border-rule flex flex-col">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-rule flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-ink" />
          <h2 className="font-serif text-lg font-medium text-ink leading-none">
            {t('studio.title')}
          </h2>
        </div>
        {config.presetId === 'custom' && (
          <button
            type="button"
            onClick={onResetWeights}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-vermilion hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t('studio.resetWeights')}</span>
          </button>
        )}
      </div>

      {/* Preset Profiles */}
      <div className="px-4 py-3.5 border-b border-rule">
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-medium text-ink">{t('studio.presets')}</span>
          <span className="text-[11px] font-mono text-slate-muted">
            {activePresetLabel.shortName}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {PRESET_PROFILES.map((preset) => {
            const isActive = config.presetId === preset.id;
            const presetLabel = getPresetLabel(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                aria-pressed={isActive}
                className={`text-left px-3 py-2 border transition-colors ${
                  isActive
                    ? 'bg-paper border-vermilion text-ink'
                    : 'bg-sheet border-rule/80 text-ink hover:border-ink/40 hover:bg-paper/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold leading-tight">
                    {presetLabel.shortName}
                  </span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-vermilion shrink-0" />}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-muted leading-snug">
                  {presetLabel.tagline}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pillar Weight Sliders */}
      <div className="px-4 py-3.5 border-b border-rule">
        <div className="flex items-baseline justify-between mb-3">
          <span className="text-xs font-medium text-ink">{t('studio.pillarWeights')}</span>
          <span className="text-[11px] text-slate-muted font-mono">100%</span>
        </div>

        <div className="space-y-3">
          {PILLAR_ORDER.map((pillarId) => {
            const pillar = pillarMap[pillarId];
            if (!pillar) return null;
            const pLabel = getPillarLabel(pillarId);
            const rawWeight = config.pillarWeights[pillarId] ?? 0;
            const sharePct =
              totalPillarWeight > 0 ? Math.round((rawWeight / totalPillarWeight) * 100) : 0;

            return (
              <div key={pillarId}>
                <div className="flex items-center justify-between text-xs mb-0.5">
                  <label
                    htmlFor={`weight-${pillarId}`}
                    className="inline-flex items-center gap-2 font-medium text-ink cursor-pointer"
                  >
                    <span
                      className="inline-block w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: pillar.color }}
                    />
                    <span>{pLabel.shortTitle}</span>
                  </label>
                  <span className="font-mono text-[11px] text-slate-muted tabular-nums">
                    {sharePct}%
                  </span>
                </div>
                <input
                  id={`weight-${pillarId}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={rawWeight}
                  onChange={(e) => onChangePillarWeight(pillarId, Number(e.target.value))}
                  className="atlas-slider"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom OneStats Indicators Section */}
      <div className="px-4 py-3.5 border-b border-rule space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-medium text-ink">{t('studio.customIndicators')}</span>
          {customIndicators.length > 0 && (
            <span className="text-[11px] font-mono text-vermilion tabular-nums">
              {t('studio.customCount', { count: customIndicators.length })}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenSearchModal}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-paper border border-ink/25 text-ink hover:border-vermilion hover:text-vermilion transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t('studio.addIndicator').replace(/^\+\s*/, '')}</span>
        </button>

        {customIndicators.length > 0 && (
          <ul className="space-y-1.5 pt-1">
            {customIndicators.map((item) => {
              const p = pillarMap[item.definition.pillar];
              const pLabel = getPillarLabel(item.definition.pillar);
              return (
                <li
                  key={item.definition.id}
                  className="flex items-start justify-between gap-2 px-2.5 py-2 bg-paper/70 border border-rule text-xs"
                >
                  <div className="min-w-0">
                    <div
                      className="font-medium text-ink leading-snug truncate"
                      title={item.definition.title}
                    >
                      {item.definition.shortTitle}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-muted font-mono">
                      <span
                        className="inline-block w-1.5 h-1.5 shrink-0"
                        style={{ backgroundColor: p?.color ?? '#1E5B63' }}
                      />
                      <span className="font-sans">{pLabel.shortTitle}</span>
                      <span>·</span>
                      <span>{getSourceTag(item.definition.id, item.definition.source)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomIndicator(item.definition.id)}
                    aria-label={`${t('studio.removeIndicator')}: ${item.definition.title}`}
                    title={t('studio.removeIndicator')}
                    className="p-0.5 text-slate-muted hover:text-vermilion transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Calibration Controls: Ideal Temp + Min Coverage */}
      <div className="px-4 py-3.5 border-b border-rule space-y-4 bg-paper/40">
        {hasClimateTempIndicator && (
          <div>
            <div className="flex items-center justify-between text-xs mb-0.5">
              <label
                htmlFor="ideal-temp-slider"
                className="inline-flex items-center gap-1.5 font-medium text-ink cursor-pointer"
              >
                <Thermometer className="w-3.5 h-3.5 text-vermilion" />
                <span>{t('studio.idealTemp')}</span>
              </label>
              <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                {config.idealTemp}°C
              </span>
            </div>
            <input
              id="ideal-temp-slider"
              type="range"
              min={8}
              max={28}
              step={1}
              value={config.idealTemp}
              onChange={(e) => onChangeIdealTemp(Number(e.target.value))}
              className="atlas-slider"
            />
            <p className="text-[11px] text-slate-muted">
              <span className="font-mono tabular-nums text-ink">
                {config.idealTemp - halfWidth}°C–{config.idealTemp + halfWidth}°C
              </span>
            </p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between text-xs mb-0.5">
            <label
              htmlFor="min-coverage-slider"
              className="font-medium text-ink cursor-pointer"
            >
              {t('studio.minCoverage')}
            </label>
            <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
              {config.minCoverage}%
            </span>
          </div>
          <input
            id="min-coverage-slider"
            type="range"
            min={0}
            max={90}
            step={5}
            value={config.minCoverage}
            onChange={(e) => onChangeMinCoverage(Number(e.target.value))}
            className="atlas-slider"
          />
          <p className="text-[11px] text-slate-muted font-mono tabular-nums">
            {t('masthead.nationsRanked', { eligible: eligibleCount, total: totalCount })}
          </p>
        </div>
      </div>

      {/* Optional Indicator-Level Weight Tuning */}
      <div className="px-4 py-3">
        <button
          type="button"
          onClick={() => setShowIndicatorWeights((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs font-medium text-slate-muted hover:text-ink transition-colors"
          aria-expanded={showIndicatorWeights}
        >
          <span>{t('studio.indicatorsCount', { count: indicators.length })}</span>
          {showIndicatorWeights ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>

        {showIndicatorWeights && (
          <div className="mt-3 space-y-4 max-h-72 overflow-y-auto pr-1">
            {PILLAR_ORDER.map((pillarId) => {
              const pillar = pillarMap[pillarId];
              const list = indicatorsByPillar[pillarId];
              if (!pillar || !list.length) return null;
              const pLabel = getPillarLabel(pillarId);
              return (
                <div key={pillarId} className="space-y-2">
                  <div className="text-[11px] font-semibold text-ink border-b border-rule pb-1">
                    {pLabel.shortTitle}
                  </div>
                  {list.map((ind) => {
                    const weightVal = config.indicatorWeights?.[ind.id] ?? ind.defaultWeight;
                    const indLabel = getIndicatorLabel(ind);
                    return (
                      <div key={ind.id}>
                        <div className="flex items-center justify-between text-[11px] gap-2">
                          <label
                            htmlFor={`ind-w-${ind.id}`}
                            className="text-slate-muted truncate cursor-pointer"
                            title={indLabel.title}
                          >
                            {indLabel.shortTitle}
                          </label>
                          <span className="font-mono tabular-nums text-ink shrink-0">
                            {weightVal.toFixed(1)}×
                          </span>
                        </div>
                        <input
                          id={`ind-w-${ind.id}`}
                          type="range"
                          min={0}
                          max={2}
                          step={0.5}
                          value={weightVal}
                          onChange={(e) =>
                            onChangeIndicatorWeight(ind.id, Number(e.target.value))
                          }
                          className="atlas-slider"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
