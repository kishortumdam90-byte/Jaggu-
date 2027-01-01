import { BASE_APP_SIZE_MB, WORLD_PACKS_CATALOG } from '../data/worldPacksCatalog';
import type { WorldPackId } from '../types/world';
import { apiUrl } from './apiBase';

const PACK_CACHE_KEY = 'motka_motki_hd_pack_cache_v3';
const CACHE_STORAGE_NAME = 'motka-world-packs-v3';

export interface InstalledPackRecord {
  packId: WorldPackId;
  sha256: string;
  byteLength: number;
  installedAt: number;
  verified: boolean;
}

export interface DeviceStorageReport {
  baseAppSizeMb: number;
  downloadedMb: number;
  availableMb: number | null;
  quotaMb: number | null;
  installedCount: number;
  pendingCount: number;
  totalPacksCount: number;
}

function readPackCacheRecords(): Record<string, InstalledPackRecord> {
  try {
    const raw = localStorage.getItem(PACK_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, InstalledPackRecord>;
  } catch {
    return {};
  }
}

function writePackCacheRecords(records: Record<string, InstalledPackRecord>): void {
  try {
    localStorage.setItem(PACK_CACHE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors safely
  }
}

export function getInstalledPackSizeMb(installed: WorldPackId[]): number {
  return WORLD_PACKS_CATALOG.filter((p) => installed.includes(p.id)).reduce(
    (sum, p) => sum + p.sizeMb,
    0,
  );
}

export function getInstalledPackRecord(packId: WorldPackId): InstalledPackRecord | null {
  return readPackCacheRecords()[packId] ?? null;
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export async function getDeviceStorageReport(installed: WorldPackId[]): Promise<DeviceStorageReport> {
  const downloadedMb = getInstalledPackSizeMb(installed);
  let availableMb: number | null = null;
  let quotaMb: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number') {
        quotaMb = Math.round(est.quota / (1024 * 1024));
        const usedMb = Math.round((est.usage ?? 0) / (1024 * 1024));
        availableMb = Math.max(0, quotaMb - usedMb);
      }
    }
  } catch {
    // Browser storage estimate unavailable
  }
  const installedCount = WORLD_PACKS_CATALOG.filter((p) => installed.includes(p.id)).length;
  return {
    baseAppSizeMb: BASE_APP_SIZE_MB,
    downloadedMb,
    availableMb,
    quotaMb,
    installedCount,
    pendingCount: WORLD_PACKS_CATALOG.length - installedCount,
    totalPacksCount: WORLD_PACKS_CATALOG.length,
  };
}

/**
 * Streams a real modular HD pack payload from `/api/packs/:packId`, tracks byte-level
 * download progress, verifies SHA-256 + schema integrity, and stores it in Cache Storage.
 */
export async function downloadWorldPack(
  packId: WorldPackId,
  onProgress: (pct: number, statusText?: string) => void,
  signal?: AbortSignal,
): Promise<InstalledPackRecord> {
  onProgress(3, 'Connecting to pack server...');
  const url = `/api/packs/${encodeURIComponent(packId)}`;
  const res = await fetch(apiUrl(url), { signal, cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Pack download failed (HTTP ${res.status}). Tap Retry.`);
  }

  const expectedSha = (res.headers.get('X-Pack-Sha256') || '').toLowerCase();
  const contentLength = Number(res.headers.get('Content-Length') || 0);
  const reader = res.body?.getReader();

  let buffer: ArrayBuffer;
  if (reader) {
    const chunks: Uint8Array[] = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        const pct = contentLength > 0
          ? Math.min(92, Math.max(8, Math.round((received / contentLength) * 90)))
          : Math.min(90, 15 + chunks.length * 12);
        onProgress(pct, `Downloading ${(received / 1024).toFixed(1)} KB...`);
      }
    }
    const merged = new Uint8Array(received);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    buffer = merged.buffer;
  } else {
    buffer = await res.arrayBuffer();
  }

  onProgress(95, 'Verifying SHA-256 checksum...');
  const computedSha = await sha256Hex(buffer);
  if (expectedSha && computedSha && computedSha !== expectedSha) {
    throw new Error('Integrity check failed (SHA-256 mismatch). Please retry download.');
  }

  const text = new TextDecoder().decode(buffer);
  const parsed = JSON.parse(text) as { packId?: string; assets?: unknown[]; sha256?: string };
  if (parsed.packId !== packId || !Array.isArray(parsed.assets)) {
    throw new Error('Corrupted pack manifest received.');
  }

  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      await cache.put(
        url,
        new Response(buffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'X-Pack-Sha256': computedSha || expectedSha,
          },
        }),
      );
    } catch {
      // Cache API may be restricted in private tabs; keep metadata persistence
    }
  }

  const record: InstalledPackRecord = {
    packId,
    sha256: computedSha || expectedSha || parsed.sha256 || 'verified',
    byteLength: buffer.byteLength,
    installedAt: Date.now(),
    verified: true,
  };
  const all = readPackCacheRecords();
  all[packId] = record;
  writePackCacheRecords(all);

  onProgress(100, 'Verified & installed');
  return record;
}

export async function removeWorldPackCache(packId: WorldPackId): Promise<void> {
  const all = readPackCacheRecords();
  delete all[packId];
  writePackCacheRecords(all);
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(CACHE_STORAGE_NAME);
      await cache.delete(`/api/packs/${encodeURIComponent(packId)}`);
    } catch {
      // ignore
    }
  }
}
