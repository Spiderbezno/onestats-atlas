import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export interface CacheEntry<T> {
  key: string;
  fetchedAt: string;
  expiresAt: number;
  data: T;
}

export interface DiskMemoryCacheOptions {
  cacheDir: string;
  defaultTtlMs: number;
}

/**
 * Two-tier cache (in-memory LRU-like Map + JSON files on disk) with TTL support.
 * Keeps repeated API reads under 5ms while persisting across server restarts.
 */
export class DiskMemoryCache {
  private readonly memory = new Map<string, CacheEntry<unknown>>();
  private readonly cacheDir: string;
  private readonly defaultTtlMs: number;

  constructor(options: DiskMemoryCacheOptions) {
    this.cacheDir = options.cacheDir;
    this.defaultTtlMs = options.defaultTtlMs;
  }

  private getFilePath(key: string): string {
    const safePrefix = key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    const hash = crypto.createHash('sha256').update(key).digest('hex').slice(0, 12);
    return path.join(this.cacheDir, `${safePrefix}_${hash}.json`);
  }

  async get<T>(key: string, allowStale = false): Promise<CacheEntry<T> | null> {
    const now = Date.now();
    const memEntry = this.memory.get(key) as CacheEntry<T> | undefined;
    if (memEntry) {
      if (allowStale || memEntry.expiresAt > now) {
        return memEntry;
      }
    }

    const filePath = this.getFilePath(key);
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (allowStale || parsed.expiresAt > now) {
        this.memory.set(key, parsed);
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, data: T, ttlMs?: number): Promise<CacheEntry<T>> {
    const effectiveTtl = ttlMs ?? this.defaultTtlMs;
    const entry: CacheEntry<T> = {
      key,
      fetchedAt: new Date().toISOString(),
      expiresAt: Date.now() + effectiveTtl,
      data,
    };

    this.memory.set(key, entry);

    await fs.mkdir(this.cacheDir, { recursive: true });
    const filePath = this.getFilePath(key);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(entry), 'utf-8');
    await fs.rename(tmpPath, filePath);

    return entry;
  }

  async clearMemory(): Promise<void> {
    this.memory.clear();
  }
}
