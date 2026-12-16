import { describe, expect, it, vi } from 'vitest';
import { fetchDatasetBundle } from '../../src/data/client';

describe('fetchDatasetBundle static-host live refresh', () => {
  it('fetches live from OneStats API when refresh=true and proxy returns SPA HTML', async () => {
    const calls: string[] = [];

    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      calls.push(url);

      if (url.startsWith('/api/onestats/bundle')) {
        return new Response('<!doctype html><html></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }

      if (url.startsWith('https://onestats.org/v1/data') && url.includes('to=2025')) {
        return new Response(
          JSON.stringify({
            from: 2015,
            to: 2025,
            data: [
              {
                indicator: 'wb:NY.GDP.PCAP.PP.CD',
                source: 'wb',
                unit: 'USD (PPP)',
                series: [{ country: 'PRT', values: [30000, 31000, 32000, 33000, 34000, 35000, 36000, 40000, 45000, 50000, 53145] }],
              },
              {
                indicator: 'cckp:tas',
                source: 'cckp',
                unit: '°C',
                series: [{ country: 'PRT', values: [15.4, 15.5, 15.6, 15.7, 15.8, 15.9, 15.7, 15.8, 15.9, 16.0, 15.8] }],
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      if (url.startsWith('https://onestats.org/v1/data') && url.includes('to=2045')) {
        const values = Array.from({ length: 31 }, (_, i) => (2015 + i === 2040 ? 16.33 : 16.0));
        return new Response(
          JSON.stringify({
            from: 2015,
            to: 2045,
            data: [
              {
                indicator: 'cckp:tas.ssp245',
                source: 'cckp',
                unit: '°C',
                series: [{ country: 'PRT', values }],
              },
              {
                indicator: 'cckp:hd35.ssp245',
                source: 'cckp',
                unit: 'days',
                series: [{ country: 'PRT', values: Array.from({ length: 31 }, () => 12.5) }],
              },
            ],
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }

      return new Response('Not found', { status: 404 });
    }) as unknown as typeof fetch;

    const bundle = await fetchDatasetBundle({ refresh: true, fetchImpl: mockFetch });

    expect(bundle.source).toBe('onestats-live');
    expect(bundle.series['wb:NY.GDP.PCAP.PP.CD']?.valuesByIso3['PRT']?.latestValue).toBe(53145);
    expect(bundle.series['cckp:tas']?.valuesByIso3['PRT']?.projection2040).toBe(16.33);
    expect(calls.some((u) => u.startsWith('https://onestats.org/v1/data'))).toBe(true);
    expect(calls.some((u) => u === '/data/onestats-snapshot.json')).toBe(false);
  });
});
