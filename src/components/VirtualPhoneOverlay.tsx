import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Chrome,
  Compass,
  ExternalLink,
  Gamepad2,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Music,
  Phone,
  PhoneOff,
  Play,
  RotateCw,
  Search,
  Send,
  Settings,
  Smartphone,
  Trash2,
  User,
  Users,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';

export type VirtualPhoneAppId =
  | 'game'
  | 'home'
  | 'whatsapp'
  | 'youtube'
  | 'chrome'
  | 'maps'
  | 'phone'
  | 'contacts'
  | 'instagram'
  | 'spotify'
  | 'gmail'
  | 'settings';

export interface VirtualContact {
  id: string;
  name: string;
  aliases: string[];
  phone: string;
  avatar: string;
  relation: string;
}

export const VIRTUAL_PHONE_CONTACTS: VirtualContact[] = [
  {
    id: 'mom',
    name: 'Mummy (Mom)',
    aliases: ['mom', 'mummy', 'mother', 'maa', 'ma'],
    phone: '+91 98765 11001',
    avatar: '👩🏽',
    relation: 'Family',
  },
  {
    id: 'dad',
    name: 'Dad (Papa)',
    aliases: ['dad', 'papa', 'father'],
    phone: '+91 98765 11002',
    avatar: '👨🏽',
    relation: 'Family',
  },
  {
    id: 'rahul_1',
    name: 'Rahul Sharma',
    aliases: ['rahul', 'rahul sharma'],
    phone: '+91 98765 22003',
    avatar: '🧑🏽',
    relation: 'Friend',
  },
  {
    id: 'rahul_2',
    name: 'Rahul Verma',
    aliases: ['rahul', 'rahul verma'],
    phone: '+91 98765 22004',
    avatar: '💻',
    relation: 'Work',
  },
  {
    id: 'motka',
    name: 'Motka',
    aliases: ['motka'],
    phone: '+91 90000 10001',
    avatar: '🦁',
    relation: 'AI Companion',
  },
  {
    id: 'motki',
    name: 'Motki',
    aliases: ['motki'],
    phone: '+91 90000 10002',
    avatar: '🐼',
    relation: 'AI Companion',
  },
  {
    id: 'choco',
    name: 'Choco',
    aliases: ['choco'],
    phone: '+91 90000 10003',
    avatar: '🐶',
    relation: 'AI Assistant',
  },
  {
    id: 'jaggu',
    name: 'Jaggu',
    aliases: ['jaggu'],
    phone: '+91 90000 10004',
    avatar: '🐵',
    relation: 'AI Friend',
  },
];

export interface VirtualActiveCall {
  name: string;
  phone: string;
  startedAt: number;
  status: 'ringing' | 'connected';
}

interface VirtualAppMeta {
  id: Exclude<VirtualPhoneAppId, 'home'>;
  label: string;
  bg: string;
  icon: React.ReactNode;
  externalUrl?: string;
}

const VIRTUAL_APPS: VirtualAppMeta[] = [
  {
    id: 'game',
    label: 'Motka-Motki',
    bg: 'from-[#e67e22] to-[#c8624d]',
    icon: <Gamepad2 className="h-6 w-6 text-white" />,
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    bg: 'from-[#22c55e] to-[#15803d]',
    icon: <MessageCircle className="h-6 w-6 text-white" />,
    externalUrl: 'https://wa.me/',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    bg: 'from-[#ef4444] to-[#b91c1c]',
    icon: <Youtube className="h-6 w-6 text-white" />,
    externalUrl: 'https://www.youtube.com/',
  },
  {
    id: 'chrome',
    label: 'Chrome',
    bg: 'from-[#3b82f6] to-[#1d4ed8]',
    icon: <Chrome className="h-6 w-6 text-white" />,
    externalUrl: 'https://www.google.com/',
  },
  {
    id: 'phone',
    label: 'Phone',
    bg: 'from-[#10b981] to-[#047857]',
    icon: <Phone className="h-6 w-6 text-white" />,
  },
  {
    id: 'contacts',
    label: 'Contacts',
    bg: 'from-[#0ea5e9] to-[#0369a1]',
    icon: <Users className="h-6 w-6 text-white" />,
  },
  {
    id: 'maps',
    label: 'Maps',
    bg: 'from-[#14b8a6] to-[#0f766e]',
    icon: <MapPin className="h-6 w-6 text-white" />,
    externalUrl: 'https://maps.google.com/',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    bg: 'from-[#ec4899] via-[#d946ef] to-[#f97316]',
    icon: <Camera className="h-6 w-6 text-white" />,
    externalUrl: 'https://www.instagram.com/',
  },
  {
    id: 'spotify',
    label: 'Spotify',
    bg: 'from-[#1db954] to-[#166534]',
    icon: <Music className="h-6 w-6 text-white" />,
    externalUrl: 'https://open.spotify.com/',
  },
  {
    id: 'gmail',
    label: 'Gmail',
    bg: 'from-[#f43f5e] to-[#be123c]',
    icon: <Mail className="h-6 w-6 text-white" />,
    externalUrl: 'https://mail.google.com/',
  },
  {
    id: 'settings',
    label: 'Settings',
    bg: 'from-[#64748b] to-[#334155]',
    icon: <Settings className="h-6 w-6 text-white" />,
  },
];

interface YoutubeSearchItem {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
}

interface VirtualPhoneOverlayProps {
  activeApp: VirtualPhoneAppId;
  recentsOpen: boolean;
  recentApps: Exclude<VirtualPhoneAppId, 'home'>[];
  activeCall: VirtualActiveCall | null;
  browserUrl: string;
  youtubeQuery: string;
  orientation: 'portrait' | 'landscape';
  touchPadEnabled: boolean;
  onSelectApp: (app: VirtualPhoneAppId) => void;
  onCloseRecents: () => void;
  onRemoveRecent: (app: Exclude<VirtualPhoneAppId, 'home'>) => void;
  onClearRecents: () => void;
  onStartCall: (name: string, phone: string) => void;
  onEndCall: () => void;
  onToggleOrientation: () => void;
  onToggleTouchPad: () => void;
  onExitPhone: () => void;
  onUpdateBrowserUrl: (url: string) => void;
  onUpdateYoutubeQuery: (q: string) => void;
}

export const VirtualPhoneOverlay: React.FC<VirtualPhoneOverlayProps> = ({
  activeApp,
  recentsOpen,
  recentApps,
  activeCall,
  browserUrl,
  youtubeQuery,
  orientation,
  touchPadEnabled,
  onSelectApp,
  onCloseRecents,
  onRemoveRecent,
  onClearRecents,
  onStartCall,
  onEndCall,
  onToggleOrientation,
  onToggleTouchPad,
  onExitPhone,
  onUpdateBrowserUrl,
  onUpdateYoutubeQuery,
}) => {
  const [homeSearch, setHomeSearch] = useState('');
  const [dialInput, setDialInput] = useState('');
  const [callSeconds, setCallSeconds] = useState(0);
  const [callMuted, setCallMuted] = useState(false);
  const [callSpeaker, setCallSpeaker] = useState(true);

  // WhatsApp local threads
  const [waChatId, setWaChatId] = useState('mom');
  const [waInput, setWaInput] = useState('');
  const [waMessages, setWaMessages] = useState<
    Record<string, Array<{ from: 'me' | 'them'; text: string; time: string }>>
  >({
    mom: [
      { from: 'them', text: 'Beta khana khaya? Motka-Motki kaisa chal raha hai?', time: '9:30 AM' },
    ],
    motka: [
      { from: 'them', text: 'Boss! Main aur Motki Mela jaane ke liye ready hain!', time: '9:35 AM' },
    ],
    choco: [
      { from: 'them', text: 'Woof Boss! Koi bhi command bolo, main turant karunga!', time: '9:38 AM' },
    ],
    rahul_1: [
      { from: 'them', text: 'Bhai aaj evening ko call karna!', time: 'Yesterday' },
    ],
  });

  // YouTube state inside Virtual Phone
  const [ytSearchInput, setYtSearchInput] = useState(youtubeQuery || 'Motka Motki cartoon hindi');
  const [ytResults, setYtResults] = useState<YoutubeSearchItem[]>([]);
  const [ytSelected, setYtSelected] = useState<YoutubeSearchItem | null>(null);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // Chrome URL input
  const [chromeInput, setChromeInput] = useState(
    browserUrl || 'https://en.m.wikipedia.org/wiki/Special:Random',
  );

  // Maps query
  const [mapQuery, setMapQuery] = useState('India Gate, New Delhi');

  useEffect(() => {
    setChromeInput(browserUrl);
  }, [browserUrl]);

  useEffect(() => {
    if (youtubeQuery) setYtSearchInput(youtubeQuery);
  }, [youtubeQuery]);

  // Active call timer
  useEffect(() => {
    if (!activeCall) {
      setCallSeconds(0);
      return;
    }
    const iv = window.setInterval(() => {
      setCallSeconds(Math.max(0, Math.floor((Date.now() - activeCall.startedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(iv);
  }, [activeCall]);

  // Auto-load YouTube search when opening YouTube app
  const fetchYoutubeVideos = async (raw: string) => {
    const q = raw.trim() || 'Motka Motki cartoon hindi';
    setYtLoading(true);
    setYtError(null);
    onUpdateYoutubeQuery(q);
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { results?: YoutubeSearchItem[] };
      const items = Array.isArray(data.results) ? data.results : [];
      setYtResults(items);
      if (items.length > 0) setYtSelected(items[0]);
      else setYtError('No embed results found—use "Open YouTube" button below.');
    } catch {
      setYtError('Network error—tap "Open YouTube" below.');
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    if (activeApp === 'youtube' && ytResults.length === 0 && !ytLoading) {
      void fetchYoutubeVideos(ytSearchInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeApp]);

  const nowTime = useMemo(() => {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, []);

  const appGridCols = orientation === 'landscape' ? 'grid-cols-6' : 'grid-cols-4';

  const sendWaMessage = () => {
    const txt = waInput.trim();
    if (!txt) return;
    const contact = VIRTUAL_PHONE_CONTACTS.find((c) => c.id === waChatId);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setWaMessages((prev) => ({
      ...prev,
      [waChatId]: [...(prev[waChatId] || []), { from: 'me', text: txt, time }],
    }));
    setWaInput('');
    window.setTimeout(() => {
      const reply =
        waChatId === 'motka' || waChatId === 'choco' || waChatId === 'motki'
          ? `Ji Boss! "${txt}" samajh gaya 👍`
          : `Theek hai, mil gaya message (${contact?.name || 'Contact'})!`;
      setWaMessages((prev) => ({
        ...prev,
        [waChatId]: [...(prev[waChatId] || []), { from: 'them', text: reply, time }],
      }));
    }, 550);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Should we show any overlay at all?
  const showOverlay = activeApp !== 'game' || recentsOpen || Boolean(activeCall);
  if (!showOverlay) return null;

  return (
    <div className="absolute inset-0 z-[60] flex flex-col overflow-hidden bg-[#0e1118] text-white">
      {/* 1. Active Call Screen takes highest priority inside Virtual Phone */}
      {activeCall && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-between bg-gradient-to-b from-[#132433] via-[#0f1722] to-[#090d14] p-6 text-center">
          <div className="mt-4 space-y-2">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/20 text-3xl ring-2 ring-emerald-400/40">
              📞
            </div>
            <h2 className="text-xl font-bold text-white">{activeCall.name}</h2>
            <p className="text-xs text-slate-300">{activeCall.phone}</p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              {callSeconds < 2 ? 'Calling via Virtual Dialer...' : `Connected · ${formatTimer(callSeconds)}`}
            </div>
          </div>

          <div className="grid w-full max-w-[260px] grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setCallMuted((v) => !v)}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-3 text-[11px] font-semibold ${
                callMuted ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {callMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              <span>{callMuted ? 'Muted' : 'Mute'}</span>
            </button>
            <button
              type="button"
              onClick={() => setCallSpeaker((v) => !v)}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl p-3 text-[11px] font-semibold ${
                callSpeaker ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Volume2 className="h-5 w-5" />
              <span>Speaker</span>
            </button>
            <a
              href={`tel:${activeCall.phone.replace(/\s+/g, '')}`}
              className="flex flex-col items-center gap-1 rounded-2xl bg-sky-500/25 p-3 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/35"
            >
              <ExternalLink className="h-5 w-5" />
              <span>Real Dial</span>
            </a>
          </div>

          <button
            type="button"
            onClick={onEndCall}
            className="mb-4 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-red-600 text-white shadow-lg shadow-red-600/40 hover:bg-red-500"
            aria-label="End Call"
          >
            <PhoneOff className="h-6 w-6" />
          </button>
        </div>
      )}

      {/* 2. Recents / App Switcher Overlay */}
      {recentsOpen && !activeCall && (
        <div className="absolute inset-0 z-20 flex flex-col bg-[#0b0e14]/95 p-4 backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Recent Apps</h3>
            <div className="flex items-center gap-2">
              {recentApps.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecents}
                  className="flex cursor-pointer items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={onCloseRecents}
                className="cursor-pointer rounded-full bg-white/10 p-1 text-slate-200 hover:bg-white/20"
                aria-label="Close Recents"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
            {recentApps.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-xs text-slate-400">
                No recent apps open. Tap Home to launch an app!
              </div>
            ) : (
              recentApps.map((appId) => {
                const meta = VIRTUAL_APPS.find((a) => a.id === appId);
                if (!meta) return null;
                return (
                  <div
                    key={appId}
                    className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/8 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onCloseRecents();
                        onSelectApp(appId);
                      }}
                      className="flex flex-1 cursor-pointer items-center gap-3 text-left"
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${meta.bg}`}
                      >
                        {meta.icon}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{meta.label}</div>
                        <div className="text-[11px] text-slate-300">
                          {appId === 'game' ? '3D World Running' : 'Tap to open'}
                        </div>
                      </div>
                    </button>
                    {appId !== 'game' && (
                      <button
                        type="button"
                        onClick={() => onRemoveRecent(appId)}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                        aria-label={`Close ${meta.label}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 3. Android Home Screen Launcher */}
      {activeApp === 'home' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col justify-between bg-gradient-to-br from-[#1b2234] via-[#2b1f29] to-[#192826] p-4 overflow-y-auto">
          <div className="space-y-4">
            {/* Clock & Date Widget */}
            <div className="pt-1 text-center">
              <div className="text-3xl font-extrabold tracking-tight text-white">{nowTime}</div>
              <div className="text-[11px] font-medium text-white/70">
                Boss Virtual Android · Motka-Motki OS
              </div>
            </div>

            {/* Google / Web Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const q = homeSearch.trim();
                if (!q) return;
                onUpdateBrowserUrl(`https://en.m.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`);
                onSelectApp('chrome');
              }}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/12 px-3.5 py-2 backdrop-blur-md"
            >
              <Search className="h-4 w-4 text-sky-300" />
              <input
                type="text"
                value={homeSearch}
                onChange={(e) => setHomeSearch(e.target.value)}
                placeholder="Search web or open an app..."
                className="flex-1 bg-transparent text-xs text-white placeholder-white/55 focus:outline-none"
              />
            </form>

            {/* App Grid */}
            <div className={`grid ${appGridCols} gap-3 pt-1`}>
              {VIRTUAL_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onSelectApp(app.id)}
                  className="group flex cursor-pointer flex-col items-center gap-1.5"
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${app.bg} shadow-lg transition-transform group-hover:scale-105 group-active:scale-95`}
                  >
                    {app.icon}
                  </div>
                  <span className="max-w-full truncate text-[11px] font-medium text-white/90">
                    {app.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Bottom Dock */}
          <div className="mt-3 flex items-center justify-around rounded-2xl border border-white/12 bg-black/35 px-3 py-2">
            {(['phone', 'whatsapp', 'game', 'chrome'] as const).map((id) => {
              const meta = VIRTUAL_APPS.find((a) => a.id === id)!;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectApp(id)}
                  className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-br ${meta.bg} shadow transition-transform hover:scale-105`}
                  title={meta.label}
                >
                  {meta.icon}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. WhatsApp Virtual App */}
      {activeApp === 'whatsapp' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#0b141a]">
          <div className="flex items-center justify-between bg-[#1f2c34] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-[#25d366]" />
              <span className="text-sm font-bold text-white">WhatsApp</span>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href="https://wa.me/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-md bg-[#25d366] px-2 py-1 text-[10px] font-bold text-slate-950"
              >
                <ExternalLink className="h-3 w-3" />
                Real WA
              </a>
              <button
                type="button"
                onClick={() => onSelectApp('home')}
                className="cursor-pointer rounded-md bg-white/10 px-2 py-1 text-[10px] font-semibold"
              >
                Home
              </button>
            </div>
          </div>

          {/* Contact Tabs */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-[#111b21] px-2.5 py-2">
            {VIRTUAL_PHONE_CONTACTS.slice(0, 6).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setWaChatId(c.id)}
                className={`flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  waChatId === c.id ? 'bg-[#00a884] text-slate-950' : 'bg-white/8 text-slate-200'
                }`}
              >
                <span>{c.avatar}</span>
                <span>{c.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {(waMessages[waChatId] || []).map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-3 py-1.5 text-xs ${
                    m.from === 'me' ? 'bg-[#005c4b] text-white' : 'bg-[#202c33] text-slate-100'
                  }`}
                >
                  <div>{m.text}</div>
                  <div className="mt-0.5 text-right text-[9px] text-white/55">{m.time}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendWaMessage();
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-[#1f2c34] p-2"
          >
            <input
              type="text"
              value={waInput}
              onChange={(e) => setWaInput(e.target.value)}
              placeholder="Message..."
              className="flex-1 rounded-full bg-[#2a3942] px-3 py-1.5 text-xs text-white placeholder-white/50 focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#00a884] text-slate-950"
              aria-label="Send WhatsApp message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* 5. YouTube Virtual App */}
      {activeApp === 'youtube' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#0f0f0f]">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex items-center gap-1.5">
              <Youtube className="h-4 w-4 text-[#ff0000]" />
              <span className="text-sm font-bold">YouTube</span>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={
                  ytSelected
                    ? `https://www.youtube.com/watch?v=${encodeURIComponent(ytSelected.videoId)}`
                    : `https://www.youtube.com/results?search_query=${encodeURIComponent(ytSearchInput)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded bg-[#ff0000] px-2 py-1 text-[10px] font-bold text-white"
              >
                <ExternalLink className="h-3 w-3" />
                Open YT
              </a>
              <button
                type="button"
                onClick={() => onSelectApp('home')}
                className="cursor-pointer rounded bg-white/10 px-2 py-1 text-[10px]"
              >
                Home
              </button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchYoutubeVideos(ytSearchInput);
            }}
            className="flex gap-1.5 p-2.5"
          >
            <input
              type="text"
              value={ytSearchInput}
              onChange={(e) => setYtSearchInput(e.target.value)}
              placeholder="Search YouTube..."
              className="flex-1 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={ytLoading}
              className="cursor-pointer rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              {ytLoading ? '...' : 'Go'}
            </button>
          </form>

          <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-3">
            {ytSelected && (
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                <div className="aspect-video w-full">
                  <iframe
                    key={ytSelected.videoId}
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytSelected.videoId)}?autoplay=1&rel=0`}
                    title={ytSelected.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
                <div className="p-2 text-xs font-semibold text-white">{ytSelected.title}</div>
              </div>
            )}

            {ytError && <div className="text-xs text-amber-300">{ytError}</div>}

            <div className="space-y-1.5">
              {ytResults.map((item) => (
                <button
                  key={item.videoId}
                  type="button"
                  onClick={() => setYtSelected(item)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg bg-white/6 p-1.5 text-left hover:bg-white/12"
                >
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-11 w-18 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] font-semibold">{item.title}</div>
                    <div className="truncate text-[10px] text-white/60">{item.channelTitle}</div>
                  </div>
                  <Play className="h-3.5 w-3.5 shrink-0 text-white/70" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. Chrome Browser Virtual App */}
      {activeApp === 'chrome' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#1e1f22]">
          <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#2b2d31] p-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const t = chromeInput.trim();
                const safe = /^https?:\/\//i.test(t) ? t : `https://${t}`;
                onUpdateBrowserUrl(safe);
              }}
              className="flex flex-1 items-center gap-1.5"
            >
              <input
                type="text"
                value={chromeInput}
                onChange={(e) => setChromeInput(e.target.value)}
                className="flex-1 rounded-full bg-black/40 px-3 py-1 text-xs text-white focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-full bg-sky-600 px-2.5 py-1 text-[11px] font-bold"
              >
                Go
              </button>
            </form>
            <a
              href={browserUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-white/10 p-1.5 text-white hover:bg-white/20"
              title="Open in Real Tab"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="flex gap-1.5 overflow-x-auto bg-[#232529] px-2 py-1.5 text-[10px]">
            {[
              { label: 'Wikipedia', url: 'https://en.m.wikipedia.org/wiki/Main_Page' },
              { label: 'Motka Info', url: 'https://en.m.wikipedia.org/wiki/India' },
              { label: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html' },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => onUpdateBrowserUrl(b.url)}
                className="shrink-0 cursor-pointer rounded-full bg-white/10 px-2.5 py-0.5 font-semibold hover:bg-white/20"
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 bg-white">
            <iframe
              key={browserUrl}
              src={browserUrl}
              title="Virtual Chrome Browser"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )}

      {/* 7. Phone Dialer Virtual App */}
      {activeApp === 'phone' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col justify-between bg-[#0f1722] p-4 overflow-y-auto">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Phone Dialer</span>
              <button
                type="button"
                onClick={() => onSelectApp('contacts')}
                className="cursor-pointer rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold"
              >
                Contacts
              </button>
            </div>
            <div className="rounded-2xl bg-black/35 px-3 py-3 text-center text-xl font-bold tracking-wider text-white min-h-[48px]">
              {dialInput || <span className="text-sm font-normal text-white/40">Enter phone number</span>}
            </div>
          </div>

          <div className="mx-auto grid w-full max-w-[240px] grid-cols-3 gap-2 my-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDialInput((prev) => (prev.length < 16 ? prev + d : prev))}
                className="cursor-pointer rounded-full bg-white/10 py-2.5 text-base font-bold text-white hover:bg-white/20"
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (!dialInput.trim()) return;
                onStartCall(dialInput.trim(), dialInput.trim());
              }}
              className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg hover:bg-emerald-400"
              aria-label="Call Number"
            >
              <Phone className="h-5 w-5" />
            </button>
            {dialInput && (
              <button
                type="button"
                onClick={() => setDialInput((prev) => prev.slice(0, -1))}
                className="cursor-pointer rounded-full bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
              >
                ⌫
              </button>
            )}
          </div>
        </div>
      )}

      {/* 8. Contacts Virtual App */}
      {activeApp === 'contacts' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#101620]">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2.5">
            <span className="text-sm font-bold">Contacts ({VIRTUAL_PHONE_CONTACTS.length})</span>
            <button
              type="button"
              onClick={() => onSelectApp('phone')}
              className="cursor-pointer rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold"
            >
              Keypad
            </button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {VIRTUAL_PHONE_CONTACTS.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-white/6 p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-lg">
                    {c.avatar}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">{c.name}</div>
                    <div className="truncate text-[10px] text-slate-300">
                      {c.relation} · {c.phone}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onStartCall(c.name, c.phone)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-500"
                    aria-label={`Call ${c.name}`}
                  >
                    <Phone className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWaChatId(c.id);
                      onSelectApp('whatsapp');
                    }}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-sky-600 text-white hover:bg-sky-500"
                    aria-label={`Message ${c.name}`}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. Maps Virtual App */}
      {activeApp === 'maps' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#101918]">
          <div className="flex items-center justify-between border-b border-white/10 p-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Compass className="h-4 w-4 text-teal-400" />
              <span>Maps</span>
            </div>
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(mapQuery)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-[10px] font-bold"
            >
              <ExternalLink className="h-3 w-3" />
              Google Maps
            </a>
          </div>
          <div className="flex gap-1.5 p-2">
            <input
              type="text"
              value={mapQuery}
              onChange={(e) => setMapQuery(e.target.value)}
              className="flex-1 rounded-full bg-black/40 px-3 py-1 text-xs text-white focus:outline-none"
            />
          </div>
          <div className="flex-1 bg-slate-900">
            <iframe
              title="Virtual Phone Map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=77.15%2C28.55%2C77.30%2C28.68&layer=mapnik"
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )}

      {/* 10. Instagram / Spotify / Gmail Virtual Companion Cards */}
      {(activeApp === 'instagram' || activeApp === 'spotify' || activeApp === 'gmail') &&
        !recentsOpen &&
        !activeCall && (
          <div className="flex flex-1 flex-col items-center justify-between bg-gradient-to-b from-[#171923] to-[#0d0e14] p-5 text-center">
            {(() => {
              const meta = VIRTUAL_APPS.find((a) => a.id === activeApp)!;
              return (
                <>
                  <div className="mt-6 space-y-3">
                    <div
                      className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.bg} shadow-xl`}
                    >
                      {meta.icon}
                    </div>
                    <h3 className="text-lg font-bold text-white">{meta.label}</h3>
                    <p className="mx-auto max-w-[260px] text-xs text-slate-300">
                      {activeApp === 'instagram' &&
                        'Browse Reels & social feed or open Instagram directly in a new tab.'}
                      {activeApp === 'spotify' &&
                        'Stream music playlists or launch Spotify Web Player in a new tab.'}
                      {activeApp === 'gmail' &&
                        'Check your Boss inbox or open Gmail securely in a new tab.'}
                    </p>
                  </div>

                  <div className="w-full max-w-[260px] space-y-2 mb-4">
                    {meta.externalUrl && (
                      <a
                        href={meta.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r ${meta.bg} px-4 py-2.5 text-xs font-bold text-white shadow`}
                      >
                        <ExternalLink className="h-4 w-4" />
                        Open {meta.label}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectApp('game')}
                      className="w-full cursor-pointer rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      Back to Motka-Motki
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}

      {/* 11. Settings Virtual App */}
      {activeApp === 'settings' && !recentsOpen && !activeCall && (
        <div className="flex flex-1 flex-col overflow-hidden bg-[#12151c]">
          <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-slate-300" />
              <span className="text-sm font-bold">Android Settings</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectApp('home')}
              className="cursor-pointer rounded bg-white/10 px-2 py-1 text-[11px]"
            >
              Home
            </button>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-white/8 p-3">
              <div className="flex items-center gap-2">
                <RotateCw className="h-4 w-4 text-sky-400" />
                <span>Screen Orientation</span>
              </div>
              <button
                type="button"
                onClick={onToggleOrientation}
                className="cursor-pointer rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold"
              >
                {orientation === 'portrait' ? 'Portrait' : 'Landscape'}
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/8 p-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-amber-400" />
                <span>Touch Controls</span>
              </div>
              <button
                type="button"
                onClick={onToggleTouchPad}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  touchPadEnabled ? 'bg-emerald-600' : 'bg-white/15'
                }`}
              >
                {touchPadEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/8 p-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-400" />
                <span>Controller</span>
              </div>
              <span className="font-semibold text-emerald-300">Boss</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/8 p-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-purple-400" />
                <span>Virtual Bridge</span>
              </div>
              <span className="font-semibold text-purple-300">Active (11 Apps)</span>
            </div>
            <button
              type="button"
              onClick={onExitPhone}
              className="w-full cursor-pointer rounded-xl bg-rose-600/85 py-2.5 font-bold text-white hover:bg-rose-600"
            >
              Exit Virtual Phone Simulator
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
