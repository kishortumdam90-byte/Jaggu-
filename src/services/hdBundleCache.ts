const HD_CACHE_NAME = 'motka-hd-world-v5';
const HD_MANIFEST_URL = '/hd-world-assets/manifest.json';

export interface HdAssetEntry {
  key: string;
  path: string;
  kind: 'texture' | 'audio';
  byteLength: number;
  sha256: string;
}

export interface HdBundleManifest {
  version: string;
  totalBytes: number;
  totalMb: number;
  assets: HdAssetEntry[];
}

export interface HdBundleCacheStatus {
  cachedBytes: number;
  totalBytes: number;
  cachedCount: number;
  totalCount: number;
  complete: boolean;
  storageUsageMb: number | null;
}

export async function getHdBundleCacheStatus(): Promise<HdBundleCacheStatus> {
  let manifest: HdBundleManifest | null = null;
  try {
    const res = await fetch(HD_MANIFEST_URL, { cache: 'no-cache' });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      manifest = (await res.json().catch(() => null)) as HdBundleManifest | null;
    }
  } catch {
    // Offline or unavailable
  }

  const assets = manifest?.assets || [];
  const totalBytes = manifest?.totalBytes || 0;
  let cachedBytes = 0;
  let cachedCount = 0;

  if (typeof caches !== 'undefined' && assets.length > 0) {
    try {
      const cache = await caches.open(HD_CACHE_NAME);
      for (const item of assets) {
        const match = (await cache.match(item.path)) || (await caches.match(item.path));
        if (match) {
          cachedCount++;
          cachedBytes += item.byteLength;
        }
      }
    } catch {
      // Cache API unavailable
    }
  }

  let storageUsageMb: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') {
        storageUsageMb = Number((est.usage / (1024 * 1024)).toFixed(1));
      }
    }
  } catch {
    // ignore
  }

  return {
    cachedBytes,
    totalBytes,
    cachedCount,
    totalCount: assets.length,
    complete: assets.length > 0 && cachedCount === assets.length,
    storageUsageMb,
  };
}

export async function cacheAllHdBundleAssets(
  onProgress?: (pct: number, label: string) => void,
  signal?: AbortSignal,
): Promise<HdBundleCacheStatus> {
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    try {
      await navigator.storage.persist();
    } catch {
      // Ignore persistent storage denial
    }
  }

  const res = await fetch(HD_MANIFEST_URL, { signal, cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`HD manifest fetch failed (${res.status})`);
  }
  const manifest = (await res.json()) as HdBundleManifest;
  const assets = manifest.assets || [];

  if (typeof caches === 'undefined') {
    return getHdBundleCacheStatus();
  }

  const cache = await caches.open(HD_CACHE_NAME);
  await cache.put(HD_MANIFEST_URL, new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/json' },
  }));

  let doneBytes = 0;
  for (let i = 0; i < assets.length; i++) {
    if (signal?.aborted) break;
    const item = assets[i];
    const existing = await cache.match(item.path);
    if (!existing) {
      onProgress?.(
        Math.round((doneBytes / Math.max(1, manifest.totalBytes)) * 100),
        `Downloading ${item.key} (${i + 1}/${assets.length})...`,
      );
      const assetRes = await fetch(item.path, { signal });
      if (assetRes.ok) {
        await cache.put(item.path, assetRes.clone());
      }
    }
    doneBytes += item.byteLength;
    onProgress?.(
      Math.min(100, Math.round((doneBytes / Math.max(1, manifest.totalBytes)) * 100)),
      `Cached ${(doneBytes / (1024 * 1024)).toFixed(1)} / ${manifest.totalMb} MB`,
    );
  }

  return getHdBundleCacheStatus();
}
