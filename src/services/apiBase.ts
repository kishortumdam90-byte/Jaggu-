const DEFAULT_CLOUD_API_BASE =
  'https://ais-pre-2z6lp5cxpm4h3vfsrx56a7-410538969661.asia-southeast1.run.app';

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  if (proto === 'capacitor:' || proto === 'file:') return true;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
    AndroidBridge?: unknown;
    ChocoAndroidBridge?: unknown;
  };
  if (win.Capacitor?.isNativePlatform?.()) return true;
  if (win.AndroidBridge || win.ChocoAndroidBridge) return true;
  // Capacitor Android serves at https://localhost (port empty) without Vite/Express port 3000
  if (window.location.hostname === 'localhost' && !window.location.port) return true;
  return false;
}

export function getApiBaseUrl(): string {
  const envBase =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL || '';
  if (envBase.trim()) return envBase.trim().replace(/\/+$/, '');
  if (isNativeCapacitorApp()) return DEFAULT_CLOUD_API_BASE;
  return '';
}

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBaseUrl();
  return base ? `${base}${cleanPath}` : cleanPath;
}

export async function safeFetchJson<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = 16000,
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const controller = new AbortController();
  const outerSignal = init?.signal;
  if (outerSignal) {
    if (outerSignal.aborted) controller.abort();
    else outerSignal.addEventListener('abort', () => controller.abort(), { once: true });
  }
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(apiUrl(path), { ...init, signal: controller.signal });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('application/json')) {
      return { ok: false, status: res.status, data: null };
    }
    const parsed = (await res.json().catch(() => null)) as T | null;
    return { ok: res.ok && parsed !== null, status: res.status, data: parsed };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    window.clearTimeout(timer);
  }
}
