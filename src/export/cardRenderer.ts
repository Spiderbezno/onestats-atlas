import { buildComparisonCardModel, buildTop3CardModel } from './cardModel';
import type {
  ComparisonCardModel,
  ComparisonCardParams,
  Top3CardModel,
  Top3CardParams,
} from './types';

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
export const CARD_SCALE = 2;

const PALETTE = {
  paper: '#F6F4EF',
  sheet: '#FFFFFF',
  ink: '#14171A',
  muted: '#5A6570',
  subtle: '#7D8790',
  rule: '#DCD7CC',
  track: '#EDE9E0',
  vermilion: '#C84B31',
  vermilionSoft: '#FBF0ED',
} as const;

const FONTS = {
  serif: "'Newsreader', Georgia, 'Times New Roman', serif",
  sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
} as const;

function createRetinaCanvas(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  if (typeof document === 'undefined') {
    throw new Error('HTML5 Canvas rendering requires a browser DOM environment.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH * CARD_SCALE;
  canvas.height = CARD_HEIGHT * CARD_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas rendering context.');
  }
  ctx.scale(CARD_SCALE, CARD_SCALE);
  ctx.textBaseline = 'top';
  return { canvas, ctx };
}

async function ensureFontsReady(): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font loading fails
    }
  }
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const ellipsis = '…';
  let low = 0;
  let high = text.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = text.slice(0, mid) + ellipsis;
    if (ctx.measureText(candidate).width <= maxWidth) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return text.slice(0, Math.max(1, low)) + ellipsis;
}

function drawBaseFrame(
  ctx: CanvasRenderingContext2D,
  attribution: string,
  generatedLabel: string
): void {
  // Archival paper background
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle cartographic dot grid in the background margins
  ctx.fillStyle = '#E5E0D5';
  for (let x = 24; x < CARD_WIDTH; x += 24) {
    for (let y = 24; y < CARD_HEIGHT; y += 24) {
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // Crisp 4px Swiss masthead rule at top
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, CARD_WIDTH, 4);

  // Footer rule & attribution
  const footerRuleY = 576;
  ctx.fillStyle = PALETTE.rule;
  ctx.fillRect(48, footerRuleY, CARD_WIDTH - 96, 1);

  ctx.font = `400 11.5px ${FONTS.sans}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(attribution, 48, footerRuleY + 14);

  ctx.font = `500 11.5px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.subtle;
  ctx.textAlign = 'right';
  ctx.fillText(generatedLabel, CARD_WIDTH - 48, footerRuleY + 14);
  ctx.textAlign = 'left';
}

function drawTop3Card(ctx: CanvasRenderingContext2D, model: Top3CardModel): void {
  drawBaseFrame(ctx, model.attribution, model.generatedLabel);

  // Header left
  ctx.font = `600 11px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.vermilion;
  ctx.fillText(model.kicker, 48, 28);

  ctx.font = `500 36px ${FONTS.serif}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(truncateText(ctx, model.title, 620), 48, 48);

  ctx.font = `400 13.5px ${FONTS.sans}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(truncateText(ctx, model.subtitleLine, 680), 48, 96);

  // Header right: Pillar weight chips
  ctx.font = `600 10.5px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.subtle;
  ctx.textAlign = 'right';
  ctx.fillText(model.weightsLabel.toUpperCase(), CARD_WIDTH - 48, 28);
  ctx.textAlign = 'left';

  // Render 5 compact weight chips right-aligned in 2 neat rows or 1 compact strip
  const chipHeight = 24;
  const chipGap = 8;
  const chipMetrics = model.weightChips.map((chip) => {
    const label = `${chip.shortTitle} ${chip.weightPercent}%`;
    ctx.font = `500 11px ${FONTS.mono}`;
    const width = Math.ceil(ctx.measureText(label).width) + 26;
    return { chip, label, width };
  });

  // Pack into up to 2 right-aligned rows within 470px width
  const maxRowWidth = 470;
  const rows: Array<typeof chipMetrics> = [[]];
  let currentWidth = 0;
  for (const item of chipMetrics) {
    const nextWidth =
      currentWidth === 0 ? item.width : currentWidth + chipGap + item.width;
    if (nextWidth > maxRowWidth && rows[rows.length - 1].length > 0) {
      rows.push([item]);
      currentWidth = item.width;
    } else {
      rows[rows.length - 1].push(item);
      currentWidth = nextWidth;
    }
  }

  rows.forEach((row, rowIdx) => {
    const totalW =
      row.reduce((sum, item) => sum + item.width, 0) +
      Math.max(0, row.length - 1) * chipGap;
    let cursorX = CARD_WIDTH - 48 - totalW;
    const y = 48 + rowIdx * (chipHeight + 6);

    for (const item of row) {
      ctx.fillStyle = PALETTE.sheet;
      ctx.fillRect(cursorX, y, item.width, chipHeight);
      ctx.strokeStyle = PALETTE.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(cursorX + 0.5, y + 0.5, item.width - 1, chipHeight - 1);

      ctx.fillStyle = item.chip.color;
      ctx.beginPath();
      ctx.arc(cursorX + 11, y + chipHeight / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `500 11px ${FONTS.mono}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(item.label, cursorX + 20, y + 6);

      cursorX += item.width + chipGap;
    }
  });

  // Hairline header separator
  ctx.fillStyle = PALETTE.rule;
  ctx.fillRect(48, 132, CARD_WIDTH - 96, 1);

  // Body: 3 country sheets
  const cardTop = 154;
  const cardHeight = 400;
  const cardGap = 24;
  const totalBodyWidth = CARD_WIDTH - 96;

  if (model.countries.length === 0) {
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(48, cardTop, totalBodyWidth, cardHeight);
    ctx.strokeStyle = PALETTE.rule;
    ctx.strokeRect(48.5, cardTop + 0.5, totalBodyWidth - 1, cardHeight - 1);

    ctx.font = `400 16px ${FONTS.sans}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'center';
    ctx.fillText(model.emptyMessage, CARD_WIDTH / 2, cardTop + cardHeight / 2 - 10);
    ctx.textAlign = 'left';
    return;
  }

  const cardWidth = (totalBodyWidth - cardGap * 2) / 3;

  model.countries.forEach((country, idx) => {
    const x = 48 + idx * (cardWidth + cardGap);
    const y = cardTop;

    // Sheet background & border
    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(x, y, cardWidth, cardHeight);
    ctx.strokeStyle = PALETTE.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, cardWidth - 1, cardHeight - 1);

    // Top accent bar (vermilion for #1, ink for #2, muted slate for #3)
    ctx.fillStyle =
      idx === 0 ? PALETTE.vermilion : idx === 1 ? PALETTE.ink : PALETTE.subtle;
    ctx.fillRect(x, y, cardWidth, idx === 0 ? 4 : 2);

    const padX = x + 22;
    const innerW = cardWidth - 44;

    // Rank badge & ISO3
    ctx.font = `600 13px ${FONTS.mono}`;
    ctx.fillStyle = idx === 0 ? PALETTE.vermilion : PALETTE.ink;
    ctx.fillText(`#${country.rank}`, padX, y + 20);

    ctx.font = `500 11.5px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.textAlign = 'right';
    ctx.fillText(country.iso3, x + cardWidth - 22, y + 21);
    ctx.textAlign = 'left';

    // Country name & region
    ctx.font = `500 24px ${FONTS.serif}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(truncateText(ctx, country.name, innerW), padX, y + 44);

    ctx.font = `400 12px ${FONTS.sans}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(truncateText(ctx, country.regionLabel, innerW), padX, y + 76);

    // Composite score hero
    ctx.font = `600 40px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(country.formattedScore, padX, y + 106);

    const scoreW = ctx.measureText(country.formattedScore).width;
    ctx.font = `400 14px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillText('/ 100', padX + scoreW + 6, y + 128);

    // Coverage pill right-aligned next to score
    ctx.font = `500 11px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(country.coverageLabel, x + cardWidth - 22, y + 130);
    ctx.textAlign = 'left';

    // Divider
    ctx.fillStyle = PALETTE.rule;
    ctx.fillRect(padX, y + 162, innerW, 1);

    // 5-pillar micro-bars
    const barStartY = y + 178;
    const rowStep = 42;
    country.pillars.forEach((pillar, pIdx) => {
      const py = barStartY + pIdx * rowStep;

      ctx.font = `500 12px ${FONTS.sans}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(truncateText(ctx, pillar.shortTitle, innerW - 48), padX, py);

      ctx.font = `500 12px ${FONTS.mono}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'right';
      ctx.fillText(pillar.formattedScore, x + cardWidth - 22, py);
      ctx.textAlign = 'left';

      // Track
      const trackY = py + 19;
      const trackH = 7;
      ctx.fillStyle = PALETTE.track;
      ctx.fillRect(padX, trackY, innerW, trackH);

      // Filled bar
      if (pillar.score !== null && Number.isFinite(pillar.score)) {
        const clamped = Math.max(0, Math.min(100, pillar.score));
        const fillW = Math.round((clamped / 100) * innerW);
        ctx.fillStyle = pillar.color;
        ctx.fillRect(padX, trackY, fillW, trackH);
      }
    });
  });
}

function drawComparisonCard(
  ctx: CanvasRenderingContext2D,
  model: ComparisonCardModel
): void {
  drawBaseFrame(ctx, model.attribution, model.generatedLabel);

  // Header left
  ctx.font = `600 11px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.vermilion;
  ctx.fillText(model.kicker, 48, 26);

  ctx.font = `500 32px ${FONTS.serif}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(truncateText(ctx, model.title, 540), 48, 44);

  ctx.font = `400 13.5px ${FONTS.sans}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(truncateText(ctx, model.countriesHeadline, 640), 48, 86);

  // Header right: Overall leader badge + profile meta
  if (model.leaderBadgeLabel) {
    ctx.font = `600 12px ${FONTS.sans}`;
    const badgeW = Math.min(380, Math.ceil(ctx.measureText(model.leaderBadgeLabel).width) + 28);
    const badgeX = CARD_WIDTH - 48 - badgeW;
    const badgeY = 34;
    ctx.fillStyle = PALETTE.vermilionSoft;
    ctx.fillRect(badgeX, badgeY, badgeW, 30);
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.lineWidth = 1;
    ctx.strokeRect(badgeX + 0.5, badgeY + 0.5, badgeW - 1, 29);

    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillText(
      truncateText(ctx, model.leaderBadgeLabel, badgeW - 20),
      badgeX + 14,
      badgeY + 8
    );
  }

  if (model.profileMeta) {
    ctx.font = `500 11.5px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.textAlign = 'right';
    ctx.fillText(model.profileMeta, CARD_WIDTH - 48, 76);
    ctx.textAlign = 'left';
  }

  // Header rule
  ctx.fillStyle = PALETTE.rule;
  ctx.fillRect(48, 114, CARD_WIDTH - 96, 1);

  const totalBodyWidth = CARD_WIDTH - 96;
  const count = Math.max(1, model.countries.length);
  const gap = 20;
  const colWidth = (totalBodyWidth - gap * (count - 1)) / count;

  // Top row: Country summary cards (y: 132..274)
  const summaryTop = 132;
  const summaryHeight = 142;

  model.countries.forEach((country, idx) => {
    const x = 48 + idx * (colWidth + gap);
    const y = summaryTop;

    ctx.fillStyle = PALETTE.sheet;
    ctx.fillRect(x, y, colWidth, summaryHeight);
    ctx.strokeStyle = PALETTE.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, colWidth - 1, summaryHeight - 1);

    // Series color stripe at top
    ctx.fillStyle = country.color;
    ctx.fillRect(x, y, colWidth, 4);

    const padX = x + 18;
    const innerW = colWidth - 36;

    // Country name + ISO3/rank
    ctx.font = `500 20px ${FONTS.serif}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(truncateText(ctx, country.name, innerW - 95), padX, y + 16);

    ctx.font = `600 11.5px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.textAlign = 'right';
    ctx.fillText(`${country.iso3} · ${country.rankLabel}`, x + colWidth - 18, y + 20);
    ctx.textAlign = 'left';

    // Score + coverage
    ctx.font = `600 32px ${FONTS.mono}`;
    ctx.fillStyle = country.color;
    ctx.fillText(country.formattedScore, padX, y + 48);

    const scoreW = ctx.measureText(country.formattedScore).width;
    ctx.font = `400 12px ${FONTS.sans}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(model.compositeLabel, padX + scoreW + 8, y + 54);
    ctx.font = `400 11px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillText(country.coverageLabel, padX + scoreW + 8, y + 70);

    // Key advantages line
    ctx.fillStyle = PALETTE.rule;
    ctx.fillRect(padX, y + 96, innerW, 1);

    ctx.font = `600 10px ${FONTS.mono}`;
    ctx.fillStyle = PALETTE.subtle;
    ctx.fillText(model.advantagesSectionLabel.toUpperCase(), padX, y + 104);

    if (country.advantages.length > 0) {
      const advText = country.advantages
        .map((a) => `${a.label} (${a.leadLabel})`)
        .join('  ·  ');
      ctx.font = `500 11.5px ${FONTS.sans}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.fillText(truncateText(ctx, advText, innerW), padX, y + 119);
    } else {
      ctx.font = `400 11.5px ${FONTS.sans}`;
      ctx.fillStyle = PALETTE.subtle;
      ctx.fillText(model.noAdvantagesLabel, padX, y + 119);
    }
  });

  // Bottom sheet: Pillar Comparison Matrix (y: 292..558)
  const matrixTop = 292;
  const matrixHeight = 266;
  ctx.fillStyle = PALETTE.sheet;
  ctx.fillRect(48, matrixTop, totalBodyWidth, matrixHeight);
  ctx.strokeStyle = PALETTE.rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(48.5, matrixTop + 0.5, totalBodyWidth - 1, matrixHeight - 1);

  // Matrix header
  ctx.font = `600 11.5px ${FONTS.mono}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(model.pillarsSectionLabel.toUpperCase(), 68, matrixTop + 16);

  // Series legend right-aligned in matrix header
  let legendX = CARD_WIDTH - 68;
  for (let i = model.countries.length - 1; i >= 0; i--) {
    const c = model.countries[i];
    ctx.font = `500 11.5px ${FONTS.sans}`;
    const labelW = ctx.measureText(c.name).width;
    legendX -= labelW;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(c.name, legendX, matrixTop + 15);
    legendX -= 14;
    ctx.fillStyle = c.color;
    ctx.fillRect(legendX, matrixTop + 18, 9, 9);
    legendX -= 18;
  }

  ctx.fillStyle = PALETTE.rule;
  ctx.fillRect(68, matrixTop + 38, totalBodyWidth - 40, 1);

  // 5 pillar rows
  const rowsStartY = matrixTop + 48;
  const rowHeight = 42;
  const labelColW = 165;
  const leaderColW = 68;
  const barAreaX = 68 + labelColW;
  const barAreaW = totalBodyWidth - 40 - labelColW - leaderColW - 12;

  model.pillarRows.forEach((row, rIdx) => {
    const ry = rowsStartY + rIdx * rowHeight;

    // Subtle alternating separator
    if (rIdx > 0) {
      ctx.fillStyle = '#F0ECE4';
      ctx.fillRect(68, ry - 4, totalBodyWidth - 40, 1);
    }

    // Pillar label
    ctx.font = `500 13px ${FONTS.sans}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(truncateText(ctx, row.shortTitle, labelColW - 14), 68, ry + 10);

    // Stacked comparison micro-bars for each pinned country
    const barCount = Math.max(1, row.scores.length);
    const barH = barCount <= 2 ? 10 : 7;
    const barGap = barCount <= 2 ? 5 : 3;
    const totalBarsH = barCount * barH + (barCount - 1) * barGap;
    const barsTop = ry + Math.round((rowHeight - 8 - totalBarsH) / 2);
    const maxTrackW = barAreaW - 46;

    row.scores.forEach((entry, sIdx) => {
      const by = barsTop + sIdx * (barH + barGap);
      ctx.fillStyle = PALETTE.track;
      ctx.fillRect(barAreaX, by, maxTrackW, barH);

      if (entry.score !== null && Number.isFinite(entry.score)) {
        const clamped = Math.max(0, Math.min(100, entry.score));
        const fillW = Math.round((clamped / 100) * maxTrackW);
        ctx.fillStyle = entry.color;
        ctx.fillRect(barAreaX, by, fillW, barH);
      }

      ctx.font = `500 10.5px ${FONTS.mono}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(entry.formattedScore, barAreaX + maxTrackW + 8, by - 1);
    });

    // Leader ISO3 badge
    if (row.leaderIso3) {
      ctx.font = `600 11px ${FONTS.mono}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'right';
      ctx.fillText(row.leaderIso3, CARD_WIDTH - 68, ry + 11);
      ctx.textAlign = 'left';
    }
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to encode PNG blob from canvas.'));
      }
    }, 'image/png');
  });
}

/**
 * Render a 2x retina (1200×630 logical, 2400×1260 backing) editorial Top-3 PNG Blob.
 */
export async function renderTop3CardPng(params: Top3CardParams): Promise<Blob> {
  await ensureFontsReady();
  const model = buildTop3CardModel(params);
  const { canvas, ctx } = createRetinaCanvas();
  drawTop3Card(ctx, model);
  return canvasToPngBlob(canvas);
}

/**
 * Render a 2x retina editorial Top-3 PNG Data URL (`data:image/png;base64,...`).
 */
export async function renderTop3CardDataUrl(
  params: Top3CardParams
): Promise<string> {
  await ensureFontsReady();
  const model = buildTop3CardModel(params);
  const { canvas, ctx } = createRetinaCanvas();
  drawTop3Card(ctx, model);
  return canvas.toDataURL('image/png');
}

/**
 * Render a 2x retina (1200×630 logical, 2400×1260 backing) Head-to-Head Comparison PNG Blob.
 */
export async function renderComparisonCardPng(
  params: ComparisonCardParams
): Promise<Blob> {
  await ensureFontsReady();
  const model = buildComparisonCardModel(params);
  const { canvas, ctx } = createRetinaCanvas();
  drawComparisonCard(ctx, model);
  return canvasToPngBlob(canvas);
}

/**
 * Render a 2x retina Head-to-Head Comparison PNG Data URL (`data:image/png;base64,...`).
 */
export async function renderComparisonCardDataUrl(
  params: ComparisonCardParams
): Promise<string> {
  await ensureFontsReady();
  const model = buildComparisonCardModel(params);
  const { canvas, ctx } = createRetinaCanvas();
  drawComparisonCard(ctx, model);
  return canvas.toDataURL('image/png');
}

/**
 * Trigger a browser download for a generated PNG Blob.
 */
export function downloadBlobAsPng(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('PNG download requires a browser DOM environment.');
  }
  const safeFilename = filename.endsWith('.png') ? filename : `${filename}.png`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = safeFilename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
