import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { INDICATOR_BY_ID } from '../../src/data/indicators';
import {
  buildDatasetBundle,
  parseOneStatsIndicator,
  type OneStatsDataResponseRaw,
} from '../../server/onestats-parser';
import { OneStatsService } from '../../server/onestats-service';

describe('OneStats parser', () => {
  it('picks latest non-null value, preserves genuine zeros, and filters aggregates', () => {
    const raw = {
      indicator: 'wb:TM.TAX.MRCH.WM.AR.ZS',
      source: 'wb',
      unit: '%',
      series: [
        { country: 'SGP', values: [0.2, 0.1, 0, null] },
        { country: 'PRT', values: [null, null, null, null] },
        { country: 'WLD', values: [3.1, 3.0, 2.9, 2.8] },
      ],
    };

    const parsed = parseOneStatsIndicator(
      raw,
      2020,
      '2026-12-16T18:00:00Z',
      INDICATOR_BY_ID['wb:TM.TAX.MRCH.WM.AR.ZS']
    );

    expect(parsed.valuesByIso3['WLD']).toBeUndefined();
    expect(parsed.valuesByIso3['SGP']?.latestValue).toBe(0);
    expect(parsed.valuesByIso3['SGP']?.latestYear).toBe(2022);
    expect(parsed.valuesByIso3['PRT']?.latestValue).toBeNull();
    expect(parsed.valuesByIso3['PRT']?.latestYear).toBeNull();
    expect(parsed.countryCount).toBe(1);
  });

  it('extracts year 2040 for isProjection indicators and attaches projection2040 onto cckp:tas', () => {
    const historical: OneStatsDataResponseRaw = {
      from: 2023,
      to: 2025,
      data: [
        {
          indicator: 'cckp:tas',
          series: [{ country: 'PRT', values: [16.0, 16.1, 16.15] }],
        },
      ],
    };

    const projectionValues = new Array(2045 - 2015 + 1).fill(null) as Array<number | null>;
    projectionValues[2025 - 2015] = 16.17;
    projectionValues[2040 - 2015] = 16.83;
    projectionValues[2045 - 2015] = 17.05;

    const hd35Values = new Array(2045 - 2015 + 1).fill(null) as Array<number | null>;
    hd35Values[2025 - 2015] = 6.37;
    hd35Values[2040 - 2015] = 7.85;
    hd35Values[2045 - 2015] = 9.1;

    const projection: OneStatsDataResponseRaw = {
      from: 2015,
      to: 2045,
      data: [
        {
          indicator: 'cckp:tas.ssp245',
          series: [{ country: 'PRT', values: projectionValues }],
        },
        {
          indicator: 'cckp:hd35.ssp245',
          series: [{ country: 'PRT', values: hd35Values }],
        },
      ],
    };

    const bundle = buildDatasetBundle(
      historical,
      projection,
      '2026-12-16T18:00:00Z',
      'onestats-live'
    );

    expect(bundle.series['cckp:tas']?.valuesByIso3['PRT']?.latestValue).toBe(16.15);
    expect(bundle.series['cckp:tas']?.valuesByIso3['PRT']?.projection2040).toBe(16.83);
    expect(bundle.series['cckp:hd35.ssp245']?.valuesByIso3['PRT']?.latestValue).toBe(7.85);
    expect(bundle.series['cckp:hd35.ssp245']?.valuesByIso3['PRT']?.latestYear).toBe(2040);
    expect(bundle.series['cckp:hd35.ssp245']?.valuesByIso3['PRT']?.projection2040).toBe(7.85);
    expect(bundle.series['cckp:tas.ssp245']).toBeUndefined();
  });
});

describe('OneStatsService caching and refresh', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'onestats-svc-test-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('caches live responses and supports ?refresh=1 live refetch', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async (input) => {
      calls += 1;
      const url = String(input);
      const isProj = url.includes('cckp:tas.ssp245');
      const payload: OneStatsDataResponseRaw = isProj
        ? {
            from: 2040,
            to: 2040,
            data: [
              { indicator: 'cckp:tas.ssp245', series: [{ country: 'PRT', values: [16.8] }] },
              { indicator: 'cckp:hd35.ssp245', series: [{ country: 'PRT', values: [7.8] }] },
            ],
          }
        : {
            from: 2025,
            to: 2025,
            data: [
              { indicator: 'wb:NY.GDP.PCAP.PP.CD', series: [{ country: 'PRT', values: [53145] }] },
              { indicator: 'cckp:tas', series: [{ country: 'PRT', values: [16.15] }] },
            ],
          };

      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    const service = new OneStatsService({
      cacheDir: path.join(tmpDir, 'cache'),
      snapshotPath: path.join(tmpDir, 'snapshot.json'),
      fetchImpl: mockFetch,
    });

    const first = await service.getBundle(false);
    expect(first.source).toBe('onestats-live');
    expect(calls).toBe(2);

    const started = Date.now();
    const second = await service.getBundle(false);
    expect(second.source).toBe('onestats-cache');
    expect(Date.now() - started).toBeLessThan(50);
    expect(calls).toBe(2);

    const refreshed = await service.getBundle(true);
    expect(refreshed.source).toBe('onestats-live');
    expect(calls).toBe(4);
  });
});
