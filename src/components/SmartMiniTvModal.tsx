import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  FerrisWheel,
  Globe,
  Maximize2,
  Minimize2,
  Play,
  Radio,
  Search,
  Smartphone,
  Tv,
  X,
  Youtube,
} from 'lucide-react';
import { safeFetchJson } from '../services/apiBase';
import { executeSafeDeviceAction, isAndroidBridgeAvailable } from '../services/deviceBridge';
import type { DeviceActionKind, SmartTvState } from '../types/world';

interface YoutubeSearchItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
}

interface SmartMiniTvModalProps {
  tvState: SmartTvState;
  onUpdateTv: (patch: Partial<SmartTvState>) => void;
  onClose: () => void;
  onQuickWorldAction?: (action: 'mela' | 'dragon' | 'boxing' | 'racing' | 'house') => void;
}

const TV_CHANNELS = [
  { label: 'Cartoon Fun', query: 'funny cartoon comedy hindi' },
  { label: 'Hindi Hits', query: 'top hindi songs playlist' },
  { label: 'Lofi Chill', query: 'lofi beats chill radio' },
  { label: 'News Live', query: 'hindi live news today' },
  { label: 'Gaming', query: 'car racing game highlights' },
];

const ANDROID_TV_APPS: Array<{
  name: string;
  kind: DeviceActionKind;
  subtitle: string;
  url?: string;
}> = [
  { name: 'YouTube', kind: 'open_app', subtitle: 'Video App' },
  { name: 'WhatsApp', kind: 'open_whatsapp', subtitle: 'Messages' },
  { name: 'Instagram', kind: 'open_app', subtitle: 'Reels & Social' },
  { name: 'Chrome', kind: 'open_app', subtitle: 'Browser' },
  { name: 'Maps', kind: 'open_app', subtitle: 'Navigation' },
  { name: 'Spotify', kind: 'open_app', subtitle: 'Music' },
  { name: 'Gmail', kind: 'open_app', subtitle: 'Email' },
  { name: 'Settings', kind: 'open_app', subtitle: 'Device Settings' },
];

function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const embedMatch = u.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
  } catch {
    // not a URL
  }
  return null;
}

export const SmartMiniTvModal: React.FC<SmartMiniTvModalProps> = ({
  tvState,
  onUpdateTv,
  onClose,
  onQuickWorldAction,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [searchText, setSearchText] = useState(tvState.query || 'Motka Motki cartoon hindi');
  const [results, setResults] = useState<YoutubeSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [browserInput, setBrowserInput] = useState(tvState.url || 'https://en.m.wikipedia.org/wiki/Special:Random');

  const runYoutubeSearch = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim() || 'Motka Motki cartoon hindi';
      const directId = extractYoutubeId(q);
      if (directId) {
        onUpdateTv({
          mode: 'youtube',
          query: q,
          videoId: directId,
          videoTitle: 'Playing Direct Video',
          channelTitle: 'YouTube',
        });
        setStatusMsg(null);
        return;
      }

      setLoading(true);
      setStatusMsg(null);
      try {
        const res = await safeFetchJson<{ results?: YoutubeSearchItem[]; error?: string }>(
          `/api/youtube/search?q=${encodeURIComponent(q)}`,
        );
        const items = Array.isArray(res.data?.results) ? res.data.results : [];
        setResults(items);
        if (items.length > 0) {
          onUpdateTv({
            mode: 'youtube',
            query: q,
            videoId: items[0].videoId,
            videoTitle: items[0].title,
            channelTitle: items[0].channelTitle,
          });
        } else {
          setStatusMsg('Could not load search results inside TV—tap "Open in YouTube" below.');
        }
      } catch {
        setStatusMsg('Offline or blocked—tap "Open in YouTube" to open directly.');
      } finally {
        setLoading(false);
      }
    },
    [onUpdateTv],
  );

  // Sync incoming voice-triggered searches immediately
  useEffect(() => {
    if (!tvState.open) return;
    if (tvState.query) {
      setSearchText(tvState.query);
      if (!tvState.videoId && tvState.mode === 'youtube') {
        void runYoutubeSearch(tvState.query);
      }
    }
  }, [tvState.open, tvState.query, tvState.videoId, tvState.mode, runYoutubeSearch]);

  // If opened directly to YouTube without any videoId yet, auto-fetch first query
  useEffect(() => {
    if (tvState.open && tvState.mode === 'youtube' && !tvState.videoId && results.length === 0 && !loading) {
      void runYoutubeSearch(searchText);
    }
  }, [tvState.open, tvState.mode, tvState.videoId, results.length, loading, searchText, runYoutubeSearch]);

  if (!tvState.open) return null;

  const embedSrc = tvState.videoId
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(tvState.videoId)}?autoplay=1&rel=0`
    : null;

  const handleLaunchAndroidApp = (appName: string, kind: DeviceActionKind) => {
    const res = executeSafeDeviceAction({ kind, appName });
    setStatusMsg(res.message);
  };

  return (
    <div
      className={`fixed z-40 flex flex-col overflow-hidden rounded-2xl border-2 border-[#3b2d24] bg-[#161312] text-white shadow-2xl transition-all duration-200 ${
        expanded
          ? 'inset-3 sm:inset-8 md:inset-14'
          : 'bottom-3 right-3 w-[min(94vw,430px)] max-h-[78dvh]'
      }`}
    >
      {/* Smart TV Top Bezel */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#231d1a] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <Tv className="h-4 w-4 shrink-0 text-[#f59e0b]" />
          <span className="truncate text-xs font-bold tracking-wide text-[#f7e7d3]">
            Boss Smart Mini TV
          </span>
          <span className="hidden sm:inline text-[11px] text-white/55 whitespace-nowrap">
            {isAndroidBridgeAvailable() ? 'Android Bridge' : 'Web Player'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateTv({ mode: 'youtube' })}
            className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
              tvState.mode === 'youtube' ? 'bg-[#e11d48] text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            YouTube
          </button>
          <button
            type="button"
            onClick={() => onUpdateTv({ mode: 'apps' })}
            className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
              tvState.mode === 'apps' ? 'bg-[#2563eb] text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            Apps
          </button>
          <button
            type="button"
            onClick={() => onUpdateTv({ mode: 'browser' })}
            className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
              tvState.mode === 'browser' ? 'bg-[#059669] text-white' : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            Web
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Compact TV' : 'Expand TV'}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-white/10 text-white/80 hover:bg-white/20"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close TV"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-white/10 text-white/80 hover:bg-[#dc2626] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {tvState.mode === 'youtube' && (
          <>
            {/* Search & Paste Video URL */}
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                void runYoutubeSearch(searchText);
              }}
            >
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search YouTube / channel / paste video link..."
                className="flex-1 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white placeholder-white/40 focus:border-[#e11d48] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#be123c] disabled:opacity-60"
              >
                <Search className="h-3.5 w-3.5" />
                {loading ? '...' : 'Play'}
              </button>
            </form>

            {/* Quick Channels */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {TV_CHANNELS.map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => {
                    setSearchText(ch.query);
                    void runYoutubeSearch(ch.query);
                  }}
                  className="shrink-0 cursor-pointer rounded-md border border-white/10 bg-white/8 px-2.5 py-1 text-[11px] font-medium text-white/85 hover:bg-white/15 whitespace-nowrap"
                >
                  {ch.label}
                </button>
              ))}
            </div>

            {/* Embedded Screen */}
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-black">
              {embedSrc ? (
                <iframe
                  key={tvState.videoId}
                  src={embedSrc}
                  title={tvState.videoTitle || 'Boss Smart Mini TV YouTube'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-white/70">
                  <Youtube className="h-8 w-8 text-[#e11d48]" />
                  <p>Search any YouTube video or channel above to watch inside your Mini TV!</p>
                </div>
              )}
            </div>

            {/* Now Playing + Direct YouTube Fallback */}
            <div className="flex items-center justify-between gap-2 text-[11px] text-white/80">
              <div className="min-w-0 truncate">
                <strong className="text-white">{tvState.videoTitle || searchText}</strong>
                {tvState.channelTitle ? ` · ${tvState.channelTitle}` : ''}
              </div>
              <button
                type="button"
                onClick={() => {
                  const directUrl = tvState.videoId
                    ? `https://www.youtube.com/watch?v=${encodeURIComponent(tvState.videoId)}`
                    : `https://www.youtube.com/results?search_query=${encodeURIComponent(searchText)}`;
                  const res = executeSafeDeviceAction({ kind: 'open_url', url: directUrl });
                  setStatusMsg(res.message);
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <ExternalLink className="h-3 w-3" />
                Open YouTube
              </button>
            </div>

            {/* Search Playlist Queue */}
            {results.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-semibold text-white/60">Up Next in Search</div>
                <div className="grid max-h-40 gap-1.5 overflow-y-auto pr-1">
                  {results.slice(0, 6).map((item) => (
                    <button
                      key={item.videoId}
                      type="button"
                      onClick={() =>
                        onUpdateTv({
                          mode: 'youtube',
                          videoId: item.videoId,
                          videoTitle: item.title,
                          channelTitle: item.channelTitle,
                        })
                      }
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-1.5 text-left transition-colors ${
                        tvState.videoId === item.videoId
                          ? 'border-[#e11d48] bg-[#e11d48]/20'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-10 w-16 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[11px] font-semibold text-white">{item.title}</div>
                        <div className="truncate text-[10px] text-white/60">{item.channelTitle}</div>
                      </div>
                      <Play className="h-3.5 w-3.5 shrink-0 text-white/75" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tvState.mode === 'apps' && (
          <div className="space-y-3">
            <div className="text-xs text-white/75">
              Launch Android apps via {isAndroidBridgeAvailable() ? 'Native Android APK Bridge' : 'Browser Deep-Links'}:
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ANDROID_TV_APPS.map((app) => (
                <button
                  key={app.name}
                  type="button"
                  onClick={() => handleLaunchAndroidApp(app.name, app.kind)}
                  className="flex cursor-pointer flex-col items-start gap-1 rounded-xl border border-white/12 bg-white/8 p-2.5 text-left hover:border-[#f59e0b] hover:bg-white/14"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <Smartphone className="h-3.5 w-3.5 text-[#f59e0b]" />
                    {app.name}
                  </div>
                  <span className="text-[10px] text-white/60">{app.subtitle}</span>
                </button>
              ))}
            </div>

            {onQuickWorldAction && (
              <div className="border-t border-white/10 pt-2.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f59e0b]">
                  <Radio className="h-3.5 w-3.5" />
                  In-Game World Remote
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => onQuickWorldAction('mela')}
                    className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#d97706] px-2 py-1.5 text-[11px] font-bold text-white hover:bg-[#b45309]"
                  >
                    <FerrisWheel className="h-3.5 w-3.5" />
                    Mela Jhula
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickWorldAction('dragon')}
                    className="cursor-pointer rounded-lg bg-[#059669] px-2 py-1.5 text-[11px] font-bold text-white hover:bg-[#047857]"
                  >
                    Dragon Ride
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickWorldAction('boxing')}
                    className="cursor-pointer rounded-lg bg-white/12 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    Boxing Ring
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickWorldAction('racing')}
                    className="cursor-pointer rounded-lg bg-white/12 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    Turbo Race
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickWorldAction('house')}
                    className="cursor-pointer rounded-lg bg-white/12 px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    Living Room
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tvState.mode === 'browser' && (
          <div className="space-y-2.5">
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = browserInput.trim();
                const safe = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
                onUpdateTv({ url: safe });
              }}
            >
              <input
                type="text"
                value={browserInput}
                onChange={(e) => setBrowserInput(e.target.value)}
                placeholder="https://..."
                className="flex-1 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-white focus:border-[#059669] focus:outline-none"
              />
              <button
                type="submit"
                className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Globe className="h-3.5 w-3.5" />
                Go
              </button>
            </form>
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-white">
              <iframe
                src={tvState.url || browserInput}
                title="Boss Smart TV Browser"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                className="h-full w-full border-0"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/65">
              <span>Some external sites block embedded frames—open externally if blank.</span>
              <button
                type="button"
                onClick={() => {
                  const res = executeSafeDeviceAction({ kind: 'open_url', url: tvState.url || browserInput });
                  setStatusMsg(res.message);
                }}
                className="flex cursor-pointer items-center gap-1 rounded bg-white/10 px-2 py-1 text-white hover:bg-white/20"
              >
                <ExternalLink className="h-3 w-3" />
                Open Outside
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="rounded-lg border border-amber-400/30 bg-amber-950/50 px-2.5 py-1.5 text-[11px] text-amber-200">
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );
};
