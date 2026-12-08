type CacheEntry<T> = { value: T; expiresAt: number };

const globalCache = globalThis as typeof globalThis & { __codewrappedCache?: Map<string, CacheEntry<unknown>> };
const cache = globalCache.__codewrappedCache ??= new Map<string, CacheEntry<unknown>>();
const MAX_ENTRIES = 300;

export function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) { cache.delete(key); return null; }
  return entry.value as T;
}

export function hasCached<T>(key: string): boolean {
  return getCached<T>(key) !== null;
}

export function setCached<T>(key: string, value: T, ttlSeconds = 300) {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function clearCache(key?: string) {
  if (key) cache.delete(key);
  else cache.clear();
}
