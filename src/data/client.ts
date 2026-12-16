import { ONESTATS_API_BASE } from './indicators';
import { parseOneStatsSearchResults } from './customIndicators';
import type { DatasetBundle, IndicatorSeries, OneStatsSearchResult } from './types';

export interface FetchDatasetOptions {
  /** Force a live refetch from the upstream OneStats API via the proxy. */
  refresh?: boolean;
  /** Optional custom API base path (defaults to "/api/onestats"). */
  basePath?: string;
  /** Optional AbortSignal for cancellation. */
  signal?: AbortSignal;
}

export interface SearchOneStatsOptions {
  /** Maximum number of results to return (defaults to 20). */
  limit?: number;
  /** Optional source prefix filter (e.g. "wb", "imf", "cckp", "ember"). */
  source?: string;
  /** Optional custom API base path (defaults to "/api/onestats"). */
  basePath?: string;
  /** Optional AbortSignal for cancellation. */
  signal?: AbortSignal;
  /** Optional custom fetch implementation (useful for tests). */
  fetchImpl?: typeof fetch;
}

const DEFAULT_API_BASE = '/api/onestats';
const STATIC_SNAPSHOT_URL = '/data/onestats-snapshot.json';

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers?.get?.('content-type');
  // In unit tests with minimal Response mocks, headers may be omitted.
  if (!contentType) {
    return true;
  }
  return contentType.toLowerCase().includes('application/json');
}

/**
 * Fetches the full OneStats Atlas DatasetBundle.
 * Prefers the local proxy endpoint (/api/onestats/bundle), which serves from
 * disk/memory cache or fetches live from OneStats (?refresh=1).
 * Falls back to the bundled static OneStats snapshot (/data/onestats-snapshot.json)
 * when running as a static preview/build without the proxy server.
 */
export async function fetchDatasetBundle(
  options: FetchDatasetOptions = {}
): Promise<DatasetBundle> {
  const { refresh = false, basePath = DEFAULT_API_BASE, signal } = options;
  const query = refresh ? '?refresh=1' : '';
  const apiUrl = `${basePath}/bundle${query}`;

  try {
    const response = await fetch(apiUrl, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (response.ok && isJsonResponse(response)) {
      return (await response.json()) as DatasetBundle;
    }
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    // Fall through to static snapshot if proxy is unavailable (e.g., static hosting)
  }

  const fallbackResponse = await fetch(STATIC_SNAPSHOT_URL, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!fallbackResponse.ok) {
    throw new Error(
      `Failed to load OneStats dataset from both ${apiUrl} and ${STATIC_SNAPSHOT_URL} (status ${fallbackResponse.status})`
    );
  }
  return (await fallbackResponse.json()) as DatasetBundle;
}

/**
 * Fetches a single indicator time-series from the OneStats proxy.
 */
export async function fetchIndicatorSeries(
  indicatorId: string,
  options: FetchDatasetOptions = {}
): Promise<IndicatorSeries> {
  const { refresh = false, basePath = DEFAULT_API_BASE, signal } = options;
  const params = new URLSearchParams();
  if (refresh) {
    params.set('refresh', '1');
  }
  const qs = params.toString();
  const url = `${basePath}/indicator/${encodeURIComponent(indicatorId)}${qs ? `?${qs}` : ''}`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(
      `Failed to fetch indicator ${indicatorId} (HTTP ${response.status})`
    );
  }
  return (await response.json()) as IndicatorSeries;
}

/**
 * Searches the live OneStats indicator catalog.
 * Prefers the local caching proxy (`/api/onestats/search`) and falls back directly
 * to `https://onestats.org/v1/search` (CORS `*`) when the proxy is unavailable.
 */
export async function searchOneStatsIndicators(
  query: string,
  options: SearchOneStatsOptions = {}
): Promise<OneStatsSearchResult[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  const {
    limit = 20,
    source,
    basePath = DEFAULT_API_BASE,
    signal,
    fetchImpl = fetch,
  } = options;

  const clampedLimit = Math.min(100, Math.max(1, Math.floor(limit)));
  const params = new URLSearchParams({
    q: trimmed,
    limit: String(clampedLimit),
  });
  if (source?.trim()) {
    params.set('source', source.trim().toLowerCase());
  }

  const proxyUrl = `${basePath}/search?${params.toString()}`;

  try {
    const proxyResponse = await fetchImpl(proxyUrl, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (proxyResponse.ok && isJsonResponse(proxyResponse)) {
      return parseOneStatsSearchResults(await proxyResponse.json());
    }
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    // Fall through to direct OneStats search API (CORS *)
  }

  const directUrl = `${ONESTATS_API_BASE}/v1/search?${params.toString()}`;
  const directResponse = await fetchImpl(directUrl, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!directResponse.ok) {
    throw new Error(
      `Failed to search OneStats indicators for "${trimmed}" (HTTP ${directResponse.status})`
    );
  }
  return parseOneStatsSearchResults(await directResponse.json());
}
