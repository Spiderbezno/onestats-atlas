import type { GameLocale, GameMode, GameShareSummary } from './types';

const MODE_LABELS: Record<GameLocale, Record<GameMode, string>> = {
  en: {
    higher_lower: 'Higher / Lower',
    curve_mystery: 'Curve Mystery',
  },
  es: {
    higher_lower: 'Mayor o Menor',
    curve_mystery: 'Misterio de Curvas',
  },
};

/**
 * Builds crisp Wordle-style emoji grid share text for a completed Daily or Practice game.
 * Supports English ('en') and neutral professional Spanish ('es').
 */
export function buildGameShareText(
  summary: GameShareSummary,
  locale: GameLocale = 'en'
): string {
  const lang: GameLocale = locale === 'es' ? 'es' : 'en';
  const modeLabel = MODE_LABELS[lang][summary.mode];

  const header =
    summary.kind === 'daily'
      ? lang === 'es'
        ? `OneStats Atlas Diario — ${summary.dateKey}`
        : `OneStats Atlas Daily — ${summary.dateKey}`
      : lang === 'es'
        ? 'OneStats Atlas Práctica'
        : 'OneStats Atlas Practice';

  const scoreLine = `${modeLabel}: ${summary.score}/${summary.total}`;
  const gridLine = summary.results.map((passed) => (passed ? '🟩' : '🟥')).join('');

  const lines = [header, scoreLine, gridLine];

  if (summary.kind === 'daily' && typeof summary.streak === 'number' && summary.streak > 0) {
    lines.push(lang === 'es' ? `Racha: ${summary.streak}` : `Streak: ${summary.streak}`);
  }

  return lines.join('\n');
}
