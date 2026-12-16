import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Compass,
  Copy,
  Flame,
  Lightbulb,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import type { DatasetBundle } from '../data/types';
import {
  buildGameShareText,
  createPracticeSeed,
  evaluateCurveMysteryGuess,
  evaluateHigherLowerGuess,
  generateCurveMysteryChallenge,
  generateHigherLowerChallenge,
  getDailyCompletion,
  getModeStats,
  getTodayDateKey,
  recordDailyCompletion,
  searchCountriesForGuess,
  type CurveMysteryChallenge,
  type CurveMysteryEvaluation,
  type CurveMysteryOption,
  type DailyCompletionRecord,
  type GameMode,
  type GameSessionKind,
  type HigherLowerChallenge,
  type HigherLowerChoice,
  type HigherLowerEvaluation,
  type ModeStats,
} from '../game';
import { useI18n } from '../i18n';
import { formatIndicatorFromDef, formatScore, getSourceTag } from './format';
import { SparklineChart } from './SparklineChart';

interface DailyGameViewProps {
  dataset: DatasetBundle;
  onInspectCountryInAtlas: (iso3: string) => void;
  onBackToAtlas: () => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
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
}

export const DailyGameView: React.FC<DailyGameViewProps> = ({
  dataset,
  onInspectCountryInAtlas,
  onBackToAtlas,
}) => {
  const { locale, t, getIndicatorLabel, getRegionLabel } = useI18n();
  const todayKey = useMemo(() => getTodayDateKey(), []);

  const [mode, setMode] = useState<GameMode>('higher_lower');
  const [sessionKind, setSessionKind] = useState<GameSessionKind>('daily');
  const [practiceNonce, setPracticeNonce] = useState<number>(1);
  const [statsVersion, setStatsVersion] = useState<number>(0);

  const modeStats: ModeStats = useMemo(
    () => getModeStats(mode, todayKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, todayKey, statsVersion]
  );

  const savedDailyRecord: DailyCompletionRecord | null = useMemo(
    () => (sessionKind === 'daily' ? getDailyCompletion(mode, todayKey) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, sessionKind, todayKey, statsVersion]
  );

  // Higher / Lower state
  const hlChallenge: HigherLowerChallenge = useMemo(() => {
    if (sessionKind === 'practice') {
      return generateHigherLowerChallenge(dataset, {
        kind: 'practice',
        dateKey: todayKey,
        seed: createPracticeSeed('higher_lower', practiceNonce),
      });
    }
    return generateHigherLowerChallenge(dataset, {
      kind: 'daily',
      dateKey: todayKey,
    });
  }, [dataset, sessionKind, todayKey, practiceNonce]);

  const [hlRoundIdx, setHlRoundIdx] = useState(0);
  const [hlEval, setHlEval] = useState<HigherLowerEvaluation | null>(null);
  const [hlResults, setHlResults] = useState<boolean[]>([]);
  const [hlFinished, setHlFinished] = useState(false);

  // Curve Mystery state
  const cmChallenge: CurveMysteryChallenge = useMemo(() => {
    if (sessionKind === 'practice') {
      return generateCurveMysteryChallenge(dataset, {
        kind: 'practice',
        dateKey: todayKey,
        seed: createPracticeSeed('curve_mystery', practiceNonce),
      });
    }
    return generateCurveMysteryChallenge(dataset, {
      kind: 'daily',
      dateKey: todayKey,
    });
  }, [dataset, sessionKind, todayKey, practiceNonce]);

  const [cmRoundIdx, setCmRoundIdx] = useState(0);
  const [cmCluesRevealed, setCmCluesRevealed] = useState(0);
  const [cmEval, setCmEval] = useState<CurveMysteryEvaluation | null>(null);
  const [cmResults, setCmResults] = useState<boolean[]>([]);
  const [cmCluesUsedPerRound, setCmCluesUsedPerRound] = useState<number[]>([]);
  const [cmFinished, setCmFinished] = useState(false);
  const [cmSearchQuery, setCmSearchQuery] = useState('');

  const [copiedShare, setCopiedShare] = useState(false);

  // Reset active round state when switching mode, session kind, or practice nonce
  useEffect(() => {
    setHlRoundIdx(0);
    setHlEval(null);
    setHlResults([]);
    setHlFinished(false);

    setCmRoundIdx(0);
    setCmCluesRevealed(0);
    setCmEval(null);
    setCmResults([]);
    setCmCluesUsedPerRound([]);
    setCmFinished(false);
    setCmSearchQuery('');
    setCopiedShare(false);
  }, [mode, sessionKind, practiceNonce]);

  const cmSearchMatches: CurveMysteryOption[] = useMemo(() => {
    const trimmed = cmSearchQuery.trim();
    if (!trimmed) return [];
    return searchCountriesForGuess(dataset, trimmed, 6);
  }, [dataset, cmSearchQuery]);

  const handleStartPractice = useCallback(() => {
    setSessionKind('practice');
    setPracticeNonce((n) => n + 1);
  }, []);

  const handleSwitchMode = useCallback((nextMode: GameMode) => {
    setMode(nextMode);
    setSessionKind('daily');
  }, []);

  // Higher / Lower Handlers
  const currentHlRound = hlChallenge.rounds[hlRoundIdx] ?? null;

  const handleHlChoice = (choice: HigherLowerChoice) => {
    if (!currentHlRound || hlEval) return;
    const evaluation = evaluateHigherLowerGuess(currentHlRound, choice);
    setHlEval(evaluation);
  };

  const handleHlNext = () => {
    if (!hlEval) return;
    const nextResults = [...hlResults, hlEval.isCorrect];
    setHlResults(nextResults);
    setHlEval(null);

    if (hlRoundIdx + 1 >= hlChallenge.rounds.length) {
      setHlFinished(true);
      if (sessionKind === 'daily') {
        const score = nextResults.filter(Boolean).length;
        recordDailyCompletion({
          dateKey: todayKey,
          mode: 'higher_lower',
          score,
          total: hlChallenge.rounds.length,
          results: nextResults,
          completedAt: new Date().toISOString(),
        });
        setStatsVersion((v) => v + 1);
      }
    } else {
      setHlRoundIdx((i) => i + 1);
    }
  };

  // Curve Mystery Handlers
  const currentCmRound = cmChallenge.rounds[cmRoundIdx] ?? null;

  const handleCmGuess = (iso3: string) => {
    if (!currentCmRound || cmEval) return;
    const evaluation = evaluateCurveMysteryGuess(currentCmRound, iso3, cmCluesRevealed);
    setCmEval(evaluation);
    setCmSearchQuery('');
  };

  const handleCmNext = () => {
    if (!cmEval) return;
    const nextResults = [...cmResults, cmEval.isCorrect];
    const nextClues = [...cmCluesUsedPerRound, cmEval.cluesUsed];
    setCmResults(nextResults);
    setCmCluesUsedPerRound(nextClues);
    setCmEval(null);
    setCmCluesRevealed(0);
    setCmSearchQuery('');

    if (cmRoundIdx + 1 >= cmChallenge.rounds.length) {
      setCmFinished(true);
      if (sessionKind === 'daily') {
        const score = nextResults.filter(Boolean).length;
        recordDailyCompletion({
          dateKey: todayKey,
          mode: 'curve_mystery',
          score,
          total: cmChallenge.rounds.length,
          results: nextResults,
          cluesUsedPerRound: nextClues,
          completedAt: new Date().toISOString(),
        });
        setStatsVersion((v) => v + 1);
      }
    } else {
      setCmRoundIdx((i) => i + 1);
    }
  };

  // Determine if we are showing the summary card
  const showSummary =
    (mode === 'higher_lower' && (hlFinished || Boolean(savedDailyRecord))) ||
    (mode === 'curve_mystery' && (cmFinished || Boolean(savedDailyRecord)));

  const summaryData = useMemo(() => {
    if (!showSummary) return null;
    if (savedDailyRecord) {
      return {
        mode: savedDailyRecord.mode,
        kind: 'daily' as GameSessionKind,
        dateKey: savedDailyRecord.dateKey,
        score: savedDailyRecord.score,
        total: savedDailyRecord.total,
        results: savedDailyRecord.results,
        cluesUsedPerRound: savedDailyRecord.cluesUsedPerRound,
        streak: modeStats.currentStreak,
      };
    }
    if (mode === 'higher_lower') {
      return {
        mode: 'higher_lower' as GameMode,
        kind: sessionKind,
        dateKey: todayKey,
        score: hlResults.filter(Boolean).length,
        total: hlChallenge.rounds.length,
        results: hlResults,
        streak: sessionKind === 'daily' ? modeStats.currentStreak : undefined,
      };
    }
    return {
      mode: 'curve_mystery' as GameMode,
      kind: sessionKind,
      dateKey: todayKey,
      score: cmResults.filter(Boolean).length,
      total: cmChallenge.rounds.length,
      results: cmResults,
      cluesUsedPerRound: cmCluesUsedPerRound,
      streak: sessionKind === 'daily' ? modeStats.currentStreak : undefined,
    };
  }, [
    showSummary,
    savedDailyRecord,
    mode,
    sessionKind,
    todayKey,
    hlResults,
    hlChallenge.rounds.length,
    cmResults,
    cmCluesUsedPerRound,
    cmChallenge.rounds.length,
    modeStats.currentStreak,
  ]);

  const handleCopyShare = async () => {
    if (!summaryData) return;
    const shareText = buildGameShareText(summaryData, locale);
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    }
  };

  // Proportion bar percentages for Higher / Lower reveal
  const hlBarWidths = useMemo(() => {
    if (!hlEval) return { a: 50, b: 50 };
    const absA = Math.abs(hlEval.countryA.value);
    const absB = Math.abs(hlEval.countryB.value);
    const maxAbs = Math.max(absA, absB, 0.0001);
    return {
      a: Math.max(8, Math.round((absA / maxAbs) * 100)),
      b: Math.max(8, Math.round((absB / maxAbs) * 100)),
    };
  }, [hlEval]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Editorial Challenge Masthead Strip */}
      <section className="bg-sheet border border-rule p-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono px-2 py-0.5 bg-paper border border-rule text-ink">
                {sessionKind === 'daily'
                  ? t('game.dailyBadge', { date: todayKey })
                  : t('game.practiceBadge')}
              </span>
              {sessionKind === 'practice' && (
                <button
                  type="button"
                  onClick={() => setSessionKind('daily')}
                  className="text-xs font-medium text-vermilion hover:underline"
                >
                  {t('game.switchToDaily')}
                </button>
              )}
              {sessionKind === 'daily' && !showSummary && (
                <button
                  type="button"
                  onClick={handleStartPractice}
                  className="text-xs text-slate-muted hover:text-ink underline underline-offset-2"
                >
                  {t('game.switchToPractice')}
                </button>
              )}
            </div>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-ink leading-tight">
              {t('game.title')}
            </h2>
            <p className="mt-1 text-xs text-slate-muted">{t('game.subtitle')}</p>
          </div>

          {/* Compact Tabular Streak Ledger */}
          <div className="grid grid-cols-3 gap-px bg-rule border border-rule shrink-0">
            <div className="bg-paper px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-muted inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-vermilion" />
                <span>{t('game.streak')}</span>
              </div>
              <div className="font-mono text-base font-semibold text-ink tabular-nums">
                {modeStats.currentStreak}
              </div>
            </div>
            <div className="bg-paper px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-muted inline-flex items-center gap-1">
                <Trophy className="w-3 h-3 text-[#1E5B63]" />
                <span>{t('game.bestStreak')}</span>
              </div>
              <div className="font-mono text-base font-semibold text-ink tabular-nums">
                {modeStats.bestStreak}
              </div>
            </div>
            <div className="bg-paper px-3.5 py-2 text-center">
              <div className="text-[10px] text-slate-muted">{t('game.played')}</div>
              <div className="font-mono text-base font-semibold text-ink tabular-nums">
                {modeStats.gamesPlayed}
              </div>
            </div>
          </div>
        </div>

        {/* Mode Sub-Tabs */}
        <div className="mt-4 pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-rule bg-paper p-0.5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'higher_lower'}
              onClick={() => handleSwitchMode('higher_lower')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors ${
                mode === 'higher_lower'
                  ? 'bg-ink text-paper'
                  : 'text-slate-muted hover:text-ink'
              }`}
            >
              {t('game.mode.higherLower')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'curve_mystery'}
              onClick={() => handleSwitchMode('curve_mystery')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors ${
                mode === 'curve_mystery'
                  ? 'bg-ink text-paper'
                  : 'text-slate-muted hover:text-ink'
              }`}
            >
              {t('game.mode.curveMystery')}
            </button>
          </div>

          {!showSummary && (
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-slate-muted tabular-nums">
                {mode === 'higher_lower'
                  ? t('game.round', {
                      current: hlRoundIdx + 1,
                      total: hlChallenge.rounds.length,
                    })
                  : t('game.round', {
                      current: cmRoundIdx + 1,
                      total: cmChallenge.rounds.length,
                    })}
              </span>
              <div className="flex items-center gap-1" aria-hidden="true">
                {Array.from({
                  length:
                    mode === 'higher_lower'
                      ? hlChallenge.rounds.length
                      : cmChallenge.rounds.length,
                }).map((_, idx) => {
                  const activeIdx = mode === 'higher_lower' ? hlRoundIdx : cmRoundIdx;
                  const resultsArr = mode === 'higher_lower' ? hlResults : cmResults;
                  const resultVal = resultsArr[idx];
                  let bg = 'bg-paper border-rule';
                  if (resultVal === true) bg = 'bg-[#1E5B63] border-[#1E5B63]';
                  else if (resultVal === false) bg = 'bg-vermilion border-vermilion';
                  else if (idx === activeIdx) bg = 'bg-sheet border-ink';
                  return <span key={idx} className={`inline-block w-3 h-3 border ${bg}`} />;
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SUMMARY VIEW */}
      {showSummary && summaryData ? (
        <section className="bg-sheet border border-rule p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-vermilion">
                <Award className="w-4 h-4" />
                <span>
                  {summaryData.mode === 'higher_lower'
                    ? t('game.mode.higherLower')
                    : t('game.mode.curveMystery')}
                </span>
              </div>
              <h3 className="mt-1 font-serif text-3xl font-medium text-ink">
                {t('game.summary.title')}
              </h3>
              <p className="mt-1 text-sm text-slate-muted">
                {t('game.summary.scoreLine', {
                  score: summaryData.score,
                  total: summaryData.total,
                })}
              </p>
            </div>
            <div className="font-mono text-4xl font-semibold text-ink tabular-nums">
              {summaryData.score}
              <span className="text-xl text-slate-muted">/{summaryData.total}</span>
            </div>
          </div>

          {/* Editorial Emoji Result Strip */}
          <div className="bg-paper border border-rule p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-2xl leading-none" aria-label="Round results">
              {summaryData.results.map((ok, i) => (
                <span key={i}>{ok ? '🟩' : '🟥'}</span>
              ))}
            </div>
            {summaryData.kind === 'daily' && (
              <p className="text-xs text-slate-muted">{t('game.summary.dailyCompleted')}</p>
            )}
          </div>

          {/* Summary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyShare}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border transition-colors ${
                copiedShare
                  ? 'bg-[#1E5B63] text-white border-[#1E5B63]'
                  : 'bg-ink text-paper border-ink hover:bg-vermilion hover:border-vermilion'
              }`}
            >
              {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>
                {copiedShare ? t('game.summary.copied') : t('game.summary.copyResult')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleStartPractice}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sheet text-ink border border-rule hover:border-ink transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t('game.summary.playPractice')}</span>
            </button>

            <button
              type="button"
              onClick={onBackToAtlas}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-muted hover:text-ink transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t('game.summary.backToAtlas')}</span>
            </button>
          </div>
        </section>
      ) : mode === 'higher_lower' && currentHlRound ? (
        /* MODE 1: HIGHER / LOWER */
        <section className="space-y-5">
          {/* Indicator Prompt Header */}
          <div className="bg-sheet border border-rule p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-muted">
              <span className="font-mono text-[10px] px-1.5 py-0.5 bg-paper border border-rule text-ink">
                {getSourceTag(currentHlRound.indicatorId, currentHlRound.source)}
              </span>
              <span>{currentHlRound.sourceName}</span>
              {currentHlRound.unit && (
                <>
                  <span>·</span>
                  <span>{currentHlRound.unit}</span>
                </>
              )}
            </div>
            <h3 className="mt-2 font-serif text-2xl font-medium text-ink leading-snug">
              {getIndicatorLabel(currentHlRound.indicator).title}
            </h3>
            <p className="mt-1 text-xs text-slate-muted">{t('game.hl.prompt')}</p>
          </div>

          {/* Side-by-Side Country Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['A', 'B'] as const).map((side) => {
              const country =
                side === 'A' ? currentHlRound.countryA : currentHlRound.countryB;
              const isWinner = hlEval?.winner === side;
              const isChosen = hlEval?.guess === side;
              const barWidth = side === 'A' ? hlBarWidths.a : hlBarWidths.b;

              let borderClass = 'border-rule hover:border-ink';
              if (hlEval) {
                if (isWinner) borderClass = 'border-[#1E5B63] bg-[#E5F0EE]/25';
                else if (isChosen && !hlEval.isCorrect)
                  borderClass = 'border-vermilion bg-[#FBECE8]/35';
                else borderClass = 'border-rule opacity-85';
              }

              return (
                <button
                  key={side}
                  type="button"
                  disabled={Boolean(hlEval)}
                  onClick={() => handleHlChoice(side)}
                  className={`text-left bg-sheet border p-6 transition-colors flex flex-col justify-between min-h-[210px] ${borderClass} ${
                    !hlEval ? 'cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-muted">
                      <span>{country.iso3}</span>
                      <span className="font-sans">
                        {getRegionLabel(country.region)} / {country.subregion}
                      </span>
                    </div>
                    <div className="mt-2 font-serif text-3xl font-medium text-ink leading-tight">
                      {country.name}
                    </div>
                  </div>

                  {hlEval ? (
                    <div className="mt-5 space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`font-mono text-2xl font-semibold tabular-nums ${
                            isWinner ? 'text-[#175159]' : 'text-ink'
                          }`}
                        >
                          {formatIndicatorFromDef(country.value, currentHlRound.indicator)}
                        </span>
                        <span className="font-mono text-[11px] text-slate-muted tabular-nums">
                          {t('game.hl.sourceYear', {
                            source: currentHlRound.source.toUpperCase(),
                            year: country.year,
                          })}
                        </span>
                      </div>

                      {/* Animated proportion bar */}
                      <div className="h-2 bg-paper border border-rule/80 overflow-hidden">
                        <div
                          className="h-full transition-all duration-500 ease-out"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: isWinner ? '#1E5B63' : '#9E988C',
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="mt-6 pt-3 border-t border-rule/80 flex items-center justify-between text-xs font-medium text-ink">
                      <span>{t('game.hl.chooseHigher')}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-vermilion" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Verdict & Next Round Strip */}
          {hlEval && (
            <div className="bg-sheet border border-rule px-5 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border ${
                    hlEval.isCorrect
                      ? 'bg-[#E5F0EE] text-[#175159] border-[#BBD6D1]'
                      : 'bg-[#FBECE8] text-[#9B2E19] border-[#EBC5BC]'
                  }`}
                >
                  {hlEval.isCorrect ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  <span>{hlEval.isCorrect ? t('game.hl.correct') : t('game.hl.incorrect')}</span>
                </span>
                <span className="text-xs text-slate-muted">
                  {hlEval.winner === 'A' ? hlEval.countryA.name : hlEval.countryB.name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleHlNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-ink text-paper hover:bg-vermilion transition-colors"
              >
                <span>
                  {hlRoundIdx + 1 >= hlChallenge.rounds.length
                    ? t('game.hl.viewSummary')
                    : t('game.hl.nextRound')}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      ) : mode === 'curve_mystery' && currentCmRound ? (
        /* MODE 2: CURVE MYSTERY */
        <section className="space-y-5">
          {/* Mystery Prompt & Sparkline Grid */}
          <div className="bg-sheet border border-rule p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl font-medium text-ink leading-snug">
                {t('game.cm.prompt')}
              </h3>
              <span className="font-mono text-xs text-slate-muted tabular-nums">
                {t('game.cm.cluesRevealed', {
                  count: cmCluesRevealed,
                  total: currentCmRound.clues.length,
                })}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentCmRound.curves.map((curve) => {
                const indLabel = getIndicatorLabel(curve.indicator);
                return (
                  <div
                    key={curve.indicatorId}
                    className="bg-paper/60 border border-rule p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink leading-snug">
                          {indLabel.title}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 bg-sheet border border-rule text-slate-muted shrink-0">
                          {getSourceTag(curve.indicatorId, curve.source)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-base font-semibold text-ink tabular-nums">
                          {formatIndicatorFromDef(curve.latestValue, curve.indicator)}
                        </span>
                        <span className="text-[11px] text-slate-muted font-mono tabular-nums">
                          ({curve.latestYear})
                        </span>
                      </div>
                    </div>

                    <SparklineChart
                      series={curve.points}
                      color="#1E5B63"
                      format={curve.indicator.format}
                      decimals={curve.indicator.decimals}
                      width={320}
                      height={64}
                      label={indLabel.shortTitle}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progressive Clues Panel */}
          <div className="bg-sheet border border-rule p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Lightbulb className="w-3.5 h-3.5 text-vermilion" />
                <span>
                  {t('game.cm.cluesRevealed', {
                    count: cmCluesRevealed,
                    total: currentCmRound.clues.length,
                  })}
                </span>
              </div>

              {!cmEval && cmCluesRevealed < currentCmRound.clues.length ? (
                <button
                  type="button"
                  onClick={() =>
                    setCmCluesRevealed((c) => Math.min(currentCmRound.clues.length, c + 1))
                  }
                  className="px-3 py-1 text-xs font-medium bg-paper border border-ink/30 text-ink hover:border-vermilion hover:text-vermilion transition-colors"
                >
                  {t('game.cm.revealClue')}
                </button>
              ) : (
                <span className="text-[11px] font-mono text-slate-muted">
                  {t('game.cm.allCluesRevealed')}
                </span>
              )}
            </div>

            {cmCluesRevealed > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {currentCmRound.clues.slice(0, cmCluesRevealed).map((clue) => (
                  <div
                    key={clue.index}
                    className="bg-paper border border-rule px-3.5 py-2.5 text-xs"
                  >
                    <div className="font-mono text-[10px] text-slate-muted uppercase">
                      {locale === 'es' ? clue.labelEs : clue.labelEn}
                    </div>
                    <div className="mt-1 font-medium text-ink leading-snug">
                      {locale === 'es' ? clue.textEs : clue.textEn}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Choice Buttons + Free Country Search */}
          {!cmEval ? (
            <div className="bg-sheet border border-rule p-5 space-y-4">
              <div className="text-xs font-medium text-ink">{t('game.cm.chooseCountry')}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentCmRound.options.map((opt) => (
                  <button
                    key={opt.iso3}
                    type="button"
                    onClick={() => handleCmGuess(opt.iso3)}
                    className="text-left px-4 py-3 bg-paper/60 border border-rule hover:border-ink hover:bg-paper transition-colors flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-serif text-lg font-medium text-ink leading-tight">
                        {opt.name}
                      </div>
                      <div className="text-[11px] text-slate-muted">
                        {getRegionLabel(opt.region)} · {opt.subregion}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-muted">{opt.iso3}</span>
                  </button>
                ))}
              </div>

              {/* Optional Free Country Search */}
              <div className="pt-3 border-t border-rule/80">
                <div className="relative max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={cmSearchQuery}
                    onChange={(e) => setCmSearchQuery(e.target.value)}
                    placeholder={t('game.cm.searchPlaceholder')}
                    aria-label={t('game.cm.searchPlaceholder')}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-paper border border-rule text-ink placeholder:text-slate-muted focus:outline-none focus:border-ink transition-colors"
                  />
                </div>
                {cmSearchMatches.length > 0 && (
                  <div className="mt-2 max-w-sm bg-sheet border border-rule divide-y divide-rule">
                    {cmSearchMatches.map((match) => (
                      <button
                        key={match.iso3}
                        type="button"
                        onClick={() => handleCmGuess(match.iso3)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-paper flex items-center justify-between gap-2 transition-colors"
                      >
                        <span className="font-medium text-ink">{match.name}</span>
                        <span className="font-mono text-[10px] text-slate-muted">
                          {match.iso3}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Curve Mystery Reveal Card */
            <div className="bg-sheet border border-rule p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border ${
                    cmEval.isCorrect
                      ? 'bg-[#E5F0EE] text-[#175159] border-[#BBD6D1]'
                      : 'bg-[#FBECE8] text-[#9B2E19] border-[#EBC5BC]'
                  }`}
                >
                  {cmEval.isCorrect ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {cmEval.isCorrect
                      ? t('game.cm.correct', { country: cmEval.answerName })
                      : t('game.cm.incorrect', { country: cmEval.answerName })}
                  </span>
                </div>
                <div className="text-xs text-slate-muted font-mono tabular-nums pt-1">
                  {t('dossier.compositeScore')}: {formatScore(cmEval.compositeScore)}
                  {cmEval.globalRank !== null ? ` · #${cmEval.globalRank}` : ''}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectCountryInAtlas(cmEval.answerIso3)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-sheet text-ink border border-rule hover:border-ink transition-colors"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{t('game.cm.inspectInAtlas')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCmNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-ink text-paper hover:bg-vermilion transition-colors"
                >
                  <span>
                    {cmRoundIdx + 1 >= cmChallenge.rounds.length
                      ? t('game.hl.viewSummary')
                      : t('game.cm.nextRound')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
};
