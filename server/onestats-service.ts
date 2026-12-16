import fs from 'node:fs/promises';
import path from 'node:path';
import {
  HISTORICAL_BATCH_IDS,
  INDICATOR_BY_ID,
  ONESTATS_API_BASE,
  PROJECTION_BATCH_IDS,
} from '../src/data/indicators';
import { parseOneStatsSearchResponse } from '../src/data/customIndicators';
import type {
  DatasetBundle,
  IndicatorSeries,
  OneStatsSearchResponse,
} from '../src/data/types';
import { DiskMemoryCache } from './cache';
import {
  buildDatasetBundle,
  parseOneStatsIndicator,
  type OneStatsDataResponseRaw,
} from './onestats-parser';

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour (matches OneStats Cache-Control max-age=3600)
const SEARCH_TTL_MS = 15 * 60 * 1000; // 15 minutes for live indicator search queries
const BUNDLE_CACHE_KEY = 'onestats:dataset-bundle:v1';
const REQUEST_TIMEOUT_MS = 15_000;

export interface SearchIndicatorsOptions {
  limit?: number;
  source?: string;
  refresh?: boolean;
}

export interface OneStatsServiceOptions {
  cacheDir?: string;
  snapshotPath?: string;
  ttlMs?: number;
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
}

export class OneStatsService {
  private readonly cache: DiskMemoryCache;
  private readonly snapshotPath: string;
  private readonly apiBaseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private inFlightBundle: Promise<DatasetBundle> | null = null;

  constructor(options: OneStatsServiceOptions = {}) {
    const projectRoot = process.cwd();
    this.cache = new DiskMemoryCache({
      cacheDir: options.cacheDir ?? path.join(projectRoot, '.cache', 'onestats'),
      defaultTtlMs: options.ttlMs ?? DEFAULT_TTL_MS,
    });
    this.snapshotPath =
      options.snapshotPath ??
      path.join(projectRoot, 'public', 'data', 'onestats-snapshot.json');
    this.apiBaseUrl = (options.apiBaseUrl ?? ONESTATS_API_BASE).replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async fetchBatch(
    indicators: string[],
    from: number,
    to: number
  ): Promise<OneStatsDataResponseRaw> {
    const params = new URLSearchParams({
      indicator: indicators.join(','),
      countries: 'all',
      from: String(from),
      to: String(to),
    });
    const url = `${this.apiBaseUrl}/v1/data?${params.toString()}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await this.fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'OneStats-Atlas/1.0',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(
          `OneStats upstream error ${response.status} for ${url}: ${body.slice(0, 200)}`
        );
      }

      return (await response.json()) as OneStatsDataResponseRaw;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Fetches all 17 primary indicators + companion 2040 climate projection directly
   * from the live OneStats API in 2 parallel batch calls.
   */
  async fetchLiveBundle(): Promise<DatasetBundle> {
    const [historicalBatch, projectionBatch] = await Promise.all([
      this.fetchBatch(HISTORICAL_BATCH_IDS, 2015, 2025),
      this.fetchBatch(PROJECTION_BATCH_IDS, 2015, 2045),
    ]);

    const fetchedAt = new Date().toISOString();
    const bundle = buildDatasetBundle(
      historicalBatch,
      projectionBatch,
      fetchedAt,
      'onestats-live'
    );

    await this.cache.set(BUNDLE_CACHE_KEY, bundle);
    return bundle;
  }

  /**
   * Returns the DatasetBundle using cache-first strategy with optional live `?refresh=1`.
   * Falls back to stale cache or the pre-synced live snapshot on disk if offline.
   */
  async getBundle(refresh = false): Promise<DatasetBundle> {
    if (!refresh) {
      const cached = await this.cache.get<DatasetBundle>(BUNDLE_CACHE_KEY);
      if (cached) {
        return { ...cached.data, source: 'onestats-cache' };
      }
    }

    if (this.inFlightBundle) {
      return this.inFlightBundle;
    }

    const work = (async (): Promise<DatasetBundle> => {
      try {
        return await this.fetchLiveBundle();
      } catch (liveError) {
        // Fallback 1: stale cache
        const stale = await this.cache.get<DatasetBundle>(BUNDLE_CACHE_KEY, true);
        if (stale) {
          return { ...stale.data, source: 'onestats-cache' };
        }

        // Fallback 2: pre-synced live snapshot on disk
        try {
          const raw = await fs.readFile(this.snapshotPath, 'utf-8');
          const snapshot = JSON.parse(raw) as DatasetBundle;
          await this.cache.set(BUNDLE_CACHE_KEY, snapshot);
          return { ...snapshot, source: 'onestats-snapshot' };
        } catch {
          throw liveError;
        }
      }
    })();

    this.inFlightBundle = work;
    try {
      return await work;
    } finally {
      this.inFlightBundle = null;
    }
  }

  /**
   * Fetches a single indicator series (uses cached bundle if available unless refresh=true).
   */
  async getIndicator(
    indicatorId: string,
    refresh = false
  ): Promise<IndicatorSeries> {
    const def = INDICATOR_BY_ID[indicatorId];
    const cacheKey = `onestats:indicator:${indicatorId}`;

    if (!refresh) {
      const cached = await this.cache.get<IndicatorSeries>(cacheKey);
      if (cached) {
        return cached.data;
      }

      const cachedBundle = await this.cache.get<DatasetBundle>(BUNDLE_CACHE_KEY);
      if (cachedBundle?.data.series[indicatorId]) {
        return cachedBundle.data.series[indicatorId];
      }
    }

    const isProjection = def?.isProjection ?? /\.ssp\d+/i.test(indicatorId);
    const from = def ? 2015 : 2010;
    const to = isProjection ? 2045 : 2025;
    const raw = await this.fetchBatch([indicatorId], from, to);
    const item = raw.data?.[0];
    if (!item) {
      throw new Error(`Indicator not found in OneStats response: ${indicatorId}`);
    }

    const parsed = parseOneStatsIndicator(
      item,
      raw.from,
      new Date().toISOString(),
      def
    );
    await this.cache.set(cacheKey, parsed);
    return parsed;
  }

  /**
   * Searches the live OneStats indicator catalog (`/v1/search`) with a 15-minute
   * disk/memory cache TTL and stale-cache fallback on transient upstream errors.
   */
  async searchIndicators(
    query: string,
    options: SearchIndicatorsOptions = {}
  ): Promise<OneStatsSearchResponse> {
    const trimmedQuery = query.trim();
    const rawLimit = options.limit ?? 20;
    const limit = Number.isFinite(rawLimit)
      ? Math.min(100, Math.max(1, Math.floor(rawLimit)))
      : 20;
    const source = options.source?.trim().toLowerCase() ?? '';
    const refresh = options.refresh ?? false;

    if (!trimmedQuery) {
      return { query: '', matches: 0, results: [] };
    }

    const cacheKey = `onestats:search:v1:${trimmedQuery.toLowerCase()}:${source || 'all'}:${limit}`;

    if (!refresh) {
      const cached = await this.cache.get<OneStatsSearchResponse>(cacheKey);
      if (cached) {
        return cached.data;
      }
    }

    const params = new URLSearchParams({
      q: trimmedQuery,
      limit: String(limit),
    });
    if (source) {
      params.set('source', source);
    }
    const url = `${this.apiBaseUrl}/v1/search?${params.toString()}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await this.fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'OneStats-Atlas/1.0',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(
          `OneStats search upstream error ${response.status} for ${url}: ${body.slice(0, 200)}`
        );
      }

      const raw = (await response.json()) as unknown;
      const parsed = parseOneStatsSearchResponse(raw, trimmedQuery);
      await this.cache.set(cacheKey, parsed, SEARCH_TTL_MS);
      return parsed;
    } catch (error) {
      const stale = await this.cache.get<OneStatsSearchResponse>(cacheKey, true);
      if (stale) {
        return stale.data;
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Fetches live data from OneStats and writes a real snapshot to public/data/onestats-snapshot.json
   * for instantaneous first-load and static preview support.
   */
  async syncSnapshot(): Promise<{ bundle: DatasetBundle; snapshotPath: string }> {
    const bundle = await this.fetchLiveBundle();
    const snapshotBundle: DatasetBundle = {
      ...bundle,
      source: 'onestats-snapshot',
    };

    await fs.mkdir(path.dirname(this.snapshotPath), { recursive: true });
    const tmpPath = `${this.snapshotPath}.${process.pid}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(snapshotBundle), 'utf-8');
    await fs.rename(tmpPath, this.snapshotPath);

    return { bundle: snapshotBundle, snapshotPath: this.snapshotPath };
  }
}
