import type { GameMode } from './types';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
let practiceCounter = 0;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Formats a Date into a YYYY-MM-DD date key.
 * Defaults to local calendar date so users play their local daily challenge;
 * pass `useUtc = true` for UTC synchronization.
 */
export function getTodayDateKey(date: Date = new Date(), useUtc = false): string {
  const year = useUtc ? date.getUTCFullYear() : date.getFullYear();
  const month = (useUtc ? date.getUTCMonth() : date.getMonth()) + 1;
  const day = useUtc ? date.getUTCDate() : date.getDate();
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Formats a Date into a UTC YYYY-MM-DD date key.
 */
export function getTodayUtcDateKey(date: Date = new Date()): string {
  return getTodayDateKey(date, true);
}

/**
 * Validates whether a string is a valid calendar date in YYYY-MM-DD format.
 */
export function isValidDateKey(dateKey: string): boolean {
  if (!DATE_KEY_PATTERN.test(dateKey)) {
    return false;
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

/**
 * Returns the previous calendar day's YYYY-MM-DD date key using UTC arithmetic.
 */
export function getPreviousDateKey(dateKey: string): string {
  if (!isValidDateKey(dateKey)) {
    throw new Error(`Invalid dateKey: "${dateKey}". Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  return `${prev.getUTCFullYear()}-${pad2(prev.getUTCMonth() + 1)}-${pad2(prev.getUTCDate())}`;
}

/**
 * Builds the canonical deterministic seed for a given daily dateKey and mode.
 */
export function getDailySeed(dateKey: string, mode: GameMode): string {
  if (!isValidDateKey(dateKey)) {
    throw new Error(`Invalid dateKey: "${dateKey}". Expected YYYY-MM-DD.`);
  }
  return `onestats-atlas:daily:v1:${mode}:${dateKey}`;
}

/**
 * Creates a unique seed for unlimited Practice mode sessions.
 * Pass an optional `nonce` for reproducible practice sessions in tests.
 */
export function createPracticeSeed(mode: GameMode, nonce?: string | number): string {
  if (nonce !== undefined) {
    return `onestats-atlas:practice:v1:${mode}:${String(nonce)}`;
  }
  practiceCounter += 1;
  const randomPart = Math.floor(Math.random() * 0xffffffff).toString(36);
  return `onestats-atlas:practice:v1:${mode}:${Date.now().toString(36)}-${practiceCounter}-${randomPart}`;
}
