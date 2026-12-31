import React, { useEffect, useState } from 'react';
import { Download, HardDrive, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  cacheAllHdBundleAssets,
  getHdBundleCacheStatus,
  type HdBundleCacheStatus,
} from '../services/hdBundleCache';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e6d0ba] bg-[#fff8f0] p-4">
          <div className="text-xs text-[#4d3426]">
            <div className="font-semibold text-[#34241b]">Install Motka &amp; Motki App</div>
            <div className="mt-0.5 text-[#7c5d49]">
              Add to your home screen for fullscreen app launch.
            </div>
          </div>
          <button
            type="button"
            onClick={() => void install()}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#b25340]"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Install Motka & Motki App"
        aria-label="Install Motka & Motki App"
        className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#d69b8d] bg-[#c8624d] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#b25340]"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'card' ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e6d0ba] bg-[#fff8f0] p-4">
            <div className="text-xs text-[#4d3426]">
              <div className="font-semibold text-[#34241b]">Install on iPhone / iPad</div>
              <div className="mt-0.5 text-[#7c5d49]">
                Add to Home Screen from Safari for fullscreen app mode.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#dec7b0] bg-white px-3 py-2 text-xs font-semibold text-[#543929] hover:bg-[#f6e8da]"
            >
              <Download className="h-3.5 w-3.5" />
              Guide
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            title="Install on iPhone / iPad"
            aria-label="Install on iPhone / iPad"
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#e7d4be]/80 bg-[#fff8f0]/92 px-3 text-xs font-semibold text-[#422c20] shadow-sm transition-colors hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Install</span>
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
          >
            <div className="w-full max-w-sm rounded-2xl border border-[#e5cfb8] bg-[#fff9f2] p-5 shadow-2xl">
              <h3 className="font-display text-base font-bold text-[#34241b]">
                Install on iPhone / iPad
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5e4231]">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full cursor-pointer rounded-xl bg-[#c8624d] py-2.5 text-sm font-semibold text-white hover:bg-[#b25340]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="pointer-events-auto fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-[#d6a965] bg-[#fff4df] px-3 py-1.5 text-xs font-semibold text-[#6e4512] shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline Mode — Live AI voices need internet.</span>
    </div>
  );
};

export const OfflineHdBundleCard: React.FC = () => {
  const [status, setStatus] = useState<HdBundleCacheStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void getHdBundleCacheStatus().then(setStatus);
  }, []);

  const handleDownloadAll = async () => {
    setBusy(true);
    setError(null);
    setProgress({ pct: 2, label: 'Starting 55 MB offline bundle...' });
    try {
      const updated = await cacheAllHdBundleAssets((pct, label) => {
        setProgress({ pct, label });
      });
      setStatus(updated);
      setProgress(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cache failed. Retry.');
      setProgress(null);
    } finally {
      setBusy(false);
    }
  };

  const cachedMb = status ? (status.cachedBytes / (1024 * 1024)).toFixed(1) : '0.0';
  const totalMb = status ? (status.totalBytes / (1024 * 1024)).toFixed(1) : '47.4';

  return (
    <div className="rounded-xl border border-[#e6d0ba] bg-[#fff8f0] p-4 text-xs text-[#4d3426]">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-[#c8624d]" />
          <div>
            <div className="font-bold text-[#34241b]">
              Offline App Storage: {cachedMb} / {totalMb} MB HD Assets
              {status?.storageUsageMb !== null && status?.storageUsageMb !== undefined
                ? ` · Browser Used: ${status.storageUsageMb} MB`
                : ''}
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#7c5d49]">
              URL se install karne par Android WebAPK wrapper ~3 MB ka banta hai; asli 55 MB HD textures aur studio audio phone ki Offline Site Storage me save hoti hain. Full 55–60 MB standalone <code className="rounded bg-[#f3e3d3] px-1">.apk</code> file ke liye <code className="rounded bg-[#f3e3d3] px-1">RJ/build-apk.sh</code> ya GitHub Actions APK workflow chalayein.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={busy || Boolean(status?.complete)}
          onClick={() => void handleDownloadAll()}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#c8624d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b55440] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {status?.complete ? '55 MB Cached ✓' : busy ? 'Caching...' : 'Cache 55 MB Offline'}
        </button>
      </div>
      {progress && (
        <div className="mt-2.5 space-y-1">
          <div className="flex justify-between text-[10px] font-medium text-[#7c5d49]">
            <span>{progress.label}</span>
            <span className="font-mono-num">{progress.pct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ead7c3]">
            <div className="h-full bg-[#c8624d]" style={{ width: `${progress.pct}%` }} />
          </div>
        </div>
      )}
      {error && <div className="mt-2 text-[11px] font-semibold text-[#a8382b]">{error}</div>}
    </div>
  );
};

