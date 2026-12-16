import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  COUNTRIES,
  INDICATORS,
  PILLARS,
  buildCustomIndicatorDefinition,
  fetchCustomIndicator,
  mergeCustomIndicators,
  parseOneStatsSearchResponse,
  parseOneStatsSearchResults,
  parseRawIndicatorSeries,
  searchOneStatsIndicators,
  type DatasetBundle,
  type IndicatorSeries,
} from '../../src/data';
import { createConfigFromPreset, scoreDataset } from '../../src/engine';
import { OneStatsService } from '../../server/onestats-service';

describe('OneStats search parsing', () => {
  it('parses raw OneStats /v1/search snake_case responses and deduplicates IDs', () => {
    const raw = {
      query: 'broadband',
      matches: 2,
      results: [
        {
          id: 'wb:IT.NET.BBND.P2',
          name: 'Fixed broadband subscriptions (per 100 people)',
          unit: 'per 100 people',
          source: 'wb',
          topic: 'Infrastructure: Communications',
          first_year: 1998,
          last_year: 2025,
          series: 256,
        },
        {
          id: 'wb:IT.NET.BBND.P2',
          name: 'Duplicate entry should be ignored',
          unit: 'per 100 people',
          source: 'wb',
        },
        {
          id: 'imf:GGXWDG_NGDP',
          name: 'General government gross debt',
          unit: '% of GDP',
          first_year: 1980,
          last_year: 2029,
          series: 192,
        },
      ],
    };

    const parsed = parseOneStatsSearchResponse(raw);
    expect(parsed.query).toBe('broadband');
    expect(parsed.matches).toBe(2);
    expect(parsed.results).toHaveLength(2);
    expect(parsed.results[0]).toEqual({
      id: 'wb:IT.NET.BBND.P2',
      name: 'Fixed broadband subscriptions (per 100 people)',
      unit: 'per 100 people',
      source: 'wb',
      topic: 'Infrastructure: Communications',
      firstYear: 1998,
      lastYear: 2025,
      seriesCount: 256,
    });
    expect(parsed.results[1]?.source).toBe('imf');
    expect(parsed.results[1]?.seriesCount).toBe(192);
  });

  it('also parses camelCase proxy search responses and raw arrays', () => {
    const proxyPayload = {
      query: 'gdp',
      matches: 1,
      results: [
        {
          id: 'wb:NY.GDP.PCAP.PP.CD',
          name: 'GDP per capita, PPP',
          unit: 'current international $',
          source: 'wb',
          firstYear: 1990,
          lastYear: 2025,
          seriesCount: 200,
        },
      ],
    };

    const results = parseOneStatsSearchResults(proxyPayload);
    expect(results).toHaveLength(1);
    expect(results[0]?.firstYear).toBe(1990);
    expect(results[0]?.lastYear).toBe(2025);
    expect(results[0]?.seriesCount).toBe(200);

    expect(parseOneStatsSearchResults(proxyPayload.results)).toHaveLength(1);
    expect(parseOneStatsSearchResults(null)).toEqual([]);
  });
});

describe('OneStatsService.searchIndicators caching', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'onestats-search-svc-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('caches search results and supports refresh=true', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async (input) => {
      calls += 1;
      const url = String(input);
      expect(url).toContain('/v1/search?q=gdp&limit=10');
      return new Response(
        JSON.stringify({
          query: 'gdp',
          matches: 1,
          results: [
            {
              id: 'wb:NY.GDP.PCAP.PP.CD',
              name: 'GDP per capita, PPP',
              unit: 'current international $',
              source: 'wb',
              first_year: 1990,
              last_year: 2025,
              series: 200,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const service = new OneStatsService({
      cacheDir: path.join(tmpDir, 'cache'),
      fetchImpl: mockFetch,
    });

    const empty = await service.searchIndicators('   ');
    expect(empty.results).toEqual([]);
    expect(calls).toBe(0);

    const first = await service.searchIndicators('gdp', { limit: 10 });
    expect(first.results).toHaveLength(1);
    expect(calls).toBe(1);

    const cached = await service.searchIndicators('GDP', { limit: 10 });
    expect(cached.results[0]?.id).toBe('wb:NY.GDP.PCAP.PP.CD');
    expect(calls).toBe(1);

    const refreshed = await service.searchIndicators('gdp', {
      limit: 10,
      refresh: true,
    });
    expect(refreshed.results).toHaveLength(1);
    expect(calls).toBe(2);
  });
});

describe('searchOneStatsIndicators client with direct CORS fallback', () => {
  it('falls back to https://onestats.org/v1/search when local proxy fails', async () => {
    const visited: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      visited.push(url);

      if (url.startsWith('/api/onestats/search')) {
        throw new Error('Proxy unavailable');
      }

      return new Response(
        JSON.stringify({
          query: 'debt',
          matches: 1,
          results: [
            {
              id: 'imf:GGXWDG_NGDP',
              name: 'General government gross debt',
              unit: '% of GDP',
              source: 'imf',
              first_year: 1980,
              last_year: 2029,
              series: 192,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const results = await searchOneStatsIndicators('debt', {
      limit: 15,
      fetchImpl: mockFetch,
    });

    expect(visited).toEqual([
      '/api/onestats/search?q=debt&limit=15',
      'https://onestats.org/v1/search?q=debt&limit=15',
    ]);
    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe('imf:GGXWDG_NGDP');
    expect(results[0]?.lastYear).toBe(2029);
  });

  it('returns empty array without network calls for blank query', async () => {
    let called = false;
    const mockFetch: typeof fetch = async () => {
      called = true;
      return new Response('{}', { status: 200 });
    };

    const results = await searchOneStatsIndicators('   ', { fetchImpl: mockFetch });
    expect(results).toEqual([]);
    expect(called).toBe(false);
  });
});

describe('Custom indicator normalization and fetchCustomIndicator', () => {
  it('preserves honest nulls, genuine zeros, and filters aggregates', () => {
    const series = parseRawIndicatorSeries(
      {
        indicator: 'imf:GGXWDG_NGDP',
        name: 'General government gross debt',
        unit: '% of GDP',
        source: 'imf',
        series: [
          { country: 'PRT', values: [114.2, 99.1, null] },
          { country: 'EST', values: [0, 0, null] },
          { country: 'CHE', values: [null, null, null] },
          { country: 'WLD', values: [92.0, 93.1, 94.0] },
        ],
      },
      2023,
      '2026-12-16T18:30:00Z'
    );

    expect(series.valuesByIso3['WLD']).toBeUndefined();
    expect(series.valuesByIso3['PRT']?.latestValue).toBe(99.1);
    expect(series.valuesByIso3['PRT']?.latestYear).toBe(2024);
    expect(series.valuesByIso3['EST']?.latestValue).toBe(0);
    expect(series.valuesByIso3['EST']?.latestYear).toBe(2024);
    expect(series.valuesByIso3['CHE']?.latestValue).toBeNull();
    expect(series.valuesByIso3['CHE']?.latestYear).toBeNull();
    expect(series.countryCount).toBe(2);
    expect(series.yearRange).toEqual([2023, 2024]);
  });

  it('builds a valid IndicatorDefinition with inferred format, sourceName, and targetRange', () => {
    const series: IndicatorSeries = {
      indicatorId: 'imf:GGXWDG_NGDP',
      name: 'General government gross debt (% of GDP)',
      source: 'imf',
      unit: '% of GDP',
      fetchedAt: '2026-12-16T18:30:00Z',
      valuesByIso3: {
        PRT: { latestValue: 95, latestYear: 2025, series: [{ year: 2025, value: 95 }] },
        DEU: { latestValue: 62, latestYear: 2025, series: [{ year: 2025, value: 62 }] },
        CHE: { latestValue: 38, latestYear: 2025, series: [{ year: 2025, value: 38 }] },
        JPN: { latestValue: 250, latestYear: 2025, series: [{ year: 2025, value: 250 }] },
      },
      yearRange: [2025, 2025],
      countryCount: 4,
    };

    const def = buildCustomIndicatorDefinition(
      'imf:GGXWDG_NGDP',
      { pillar: 'macro', direction: 'target_range' },
      series
    );

    expect(def.id).toBe('imf:GGXWDG_NGDP');
    expect(def.title).toBe('General government gross debt (% of GDP)');
    expect(def.sourceName).toBe('IMF WEO');
    expect(def.format).toBe('percent');
    expect(def.decimals).toBe(1);
    expect(def.defaultWeight).toBe(1);
    expect(def.targetRange).toBeDefined();
    expect(def.targetRange!.min).toBeLessThanOrEqual(def.targetRange!.ideal);
    expect(def.targetRange!.ideal).toBeLessThanOrEqual(def.targetRange!.max);
  });

  it('fetches via direct OneStats CORS fallback when /api/onestats/indicator/:id fails', async () => {
    const visited: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      visited.push(url);

      if (url.startsWith('/api/onestats/indicator/')) {
        return new Response(JSON.stringify({ error: 'Offline proxy' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify({
          from: 2023,
          to: 2025,
          data: [
            {
              indicator: 'wb:SP.DYN.IMRT.IN',
              name: 'Mortality rate, infant (per 1,000 live births)',
              unit: 'per 1,000 live births',
              source: 'wb',
              series: [
                { country: 'PRT', values: [2.6, 2.5, null] },
                { country: 'JPN', values: [1.8, 1.7, null] },
                { country: 'USA', values: [5.6, 5.5, null] },
              ],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const item = await fetchCustomIndicator(
      'wb:SP.DYN.IMRT.IN',
      {
        pillar: 'quality_of_life',
        direction: 'lower_is_better',
      },
      { fetchImpl: mockFetch }
    );

    expect(visited[0]).toBe('/api/onestats/indicator/wb%3ASP.DYN.IMRT.IN');
    expect(visited[1]).toContain('https://onestats.org/v1/data?indicator=wb%3ASP.DYN.IMRT.IN');
    expect(item.definition.id).toBe('wb:SP.DYN.IMRT.IN');
    expect(item.definition.title).toBe('Mortality rate, infant (per 1,000 live births)');
    expect(item.definition.pillar).toBe('quality_of_life');
    expect(item.definition.direction).toBe('lower_is_better');
    expect(item.series.countryCount).toBe(3);
    expect(item.series.valuesByIso3['JPN']?.latestValue).toBe(1.7);
  });
});

describe('mergeCustomIndicators and scoreDataset integration', () => {
  const baseBundle: DatasetBundle = {
    version: '1.0.0',
    source: 'onestats-snapshot',
    attribution: 'OneStats',
    apiBaseUrl: 'https://onestats.org',
    fetchedAt: '2026-12-16T18:00:00Z',
    pillars: PILLARS,
    indicators: [INDICATORS[0]], // wb:NY.GDP.PCAP.PP.CD (macro)
    countries: COUNTRIES.filter((c) => ['PRT', 'DEU', 'JPN'].includes(c.iso3)),
    series: {
      [INDICATORS[0].id]: {
        indicatorId: INDICATORS[0].id,
        source: 'wb',
        unit: 'USD (PPP)',
        fetchedAt: '2026-12-16T18:00:00Z',
        valuesByIso3: {
          PRT: { latestValue: 53000, latestYear: 2025, series: [{ year: 2025, value: 53000 }] },
          DEU: { latestValue: 75000, latestYear: 2025, series: [{ year: 2025, value: 75000 }] },
          JPN: { latestValue: 55000, latestYear: 2025, series: [{ year: 2025, value: 55000 }] },
        },
        yearRange: [2025, 2025],
        countryCount: 3,
      },
    },
  };

  it('merges custom indicators purely, deduplicates by ID, and scores seamlessly via scoreDataset()', () => {
    const customSeries: IndicatorSeries = {
      indicatorId: 'imf:GGXWDG_NGDP',
      name: 'General Government Gross Debt',
      source: 'imf',
      unit: '% of GDP',
      fetchedAt: '2026-12-16T18:30:00Z',
      valuesByIso3: {
        PRT: { latestValue: 95, latestYear: 2025, series: [{ year: 2025, value: 95 }] },
        DEU: { latestValue: 62, latestYear: 2025, series: [{ year: 2025, value: 62 }] },
        JPN: { latestValue: 250, latestYear: 2025, series: [{ year: 2025, value: 250 }] },
      },
      yearRange: [2025, 2025],
      countryCount: 3,
    };

    const customDefV1 = buildCustomIndicatorDefinition(
      'imf:GGXWDG_NGDP',
      { pillar: 'macro', direction: 'higher_is_better', title: 'Debt v1' },
      customSeries
    );
    const customDefV2 = buildCustomIndicatorDefinition(
      'imf:GGXWDG_NGDP',
      { pillar: 'macro', direction: 'lower_is_better', title: 'Government Debt' },
      customSeries
    );

    const merged = mergeCustomIndicators(baseBundle, [
      { definition: customDefV1, series: customSeries },
      { definition: customDefV2, series: customSeries },
    ]);

    // Original bundle is never mutated
    expect(baseBundle.indicators).toHaveLength(1);
    expect(baseBundle.series['imf:GGXWDG_NGDP']).toBeUndefined();

    // Deduplicated: only 2 total indicators, later custom item wins
    expect(merged.indicators).toHaveLength(2);
    const added = merged.indicators.find((i) => i.id === 'imf:GGXWDG_NGDP');
    expect(added?.title).toBe('Government Debt');
    expect(added?.direction).toBe('lower_is_better');

    // Seamlessly scored by scoreDataset()
    const scored = scoreDataset(merged, {
      ...createConfigFromPreset('balanced'),
      minCoverage: 0,
    });
    const deu = scored.byIso3['DEU'];
    const jpn = scored.byIso3['JPN'];

    expect(deu?.indicators['imf:GGXWDG_NGDP']?.normalizedScore).toBe(100);
    expect(jpn?.indicators['imf:GGXWDG_NGDP']?.normalizedScore).toBe(0);
    expect(deu?.compositeScore).toBeGreaterThan(jpn?.compositeScore ?? 0);
  });
});
