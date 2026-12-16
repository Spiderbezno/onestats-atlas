import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DiskMemoryCache } from '../../server/cache';

describe('DiskMemoryCache', () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'onestats-cache-test-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('stores and retrieves values from memory and persists to disk', async () => {
    const cache = new DiskMemoryCache({ cacheDir: tmpDir, defaultTtlMs: 60_000 });
    await cache.set('wb:NY.GDP.PCAP.PP.CD', { value: 42000 });

    const memHit = await cache.get<{ value: number }>('wb:NY.GDP.PCAP.PP.CD');
    expect(memHit?.data.value).toBe(42000);

    await cache.clearMemory();
    const diskHit = await cache.get<{ value: number }>('wb:NY.GDP.PCAP.PP.CD');
    expect(diskHit?.data.value).toBe(42000);
  });

  it('respects TTL expiration unless allowStale is true', async () => {
    const cache = new DiskMemoryCache({ cacheDir: tmpDir, defaultTtlMs: 1 });
    await cache.set('expired-key', { ok: true }, -10);

    const expired = await cache.get<{ ok: boolean }>('expired-key');
    expect(expired).toBeNull();

    const stale = await cache.get<{ ok: boolean }>('expired-key', true);
    expect(stale?.data.ok).toBe(true);
  });
});
