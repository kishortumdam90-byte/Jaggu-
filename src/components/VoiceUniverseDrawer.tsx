import React, { useState } from 'react';
import {
  BookHeart,
  Check,
  Mic,
  MicOff,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  UserCheck,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { ACTIVITY_META, DEFAULT_VOICE_SETTINGS, WORLD_LOCATIONS } from '../data/catalog';
import type {
  ActivityId,
  CharacterId,
  CustomVoiceCommand,
  PersistedWorldState,
  VoiceListeningMode,
  VoiceMood,
  VoiceRoutine,
  VoiceSettings,
  VoiceShortcutSuggestion,
  VoiceSpeakerProfile,
  WorldSettings,
  ZoneId,
} from '../types/world';

import type { MicPermissionState } from '../voice/voiceInputManager';

interface VoiceUniverseDrawerProps {
  open: boolean;
  onClose: () => void;
  worldState: PersistedWorldState;
  micActive: boolean;
  micRecording: boolean;
  vadLevel: number;
  micPermissionState?: MicPermissionState;
  micPermissionError?: string | null;
  lastActionFeedback: string | null;
  canUndoRoutine: boolean;
  onUndoRoutine: () => void;
  onUpdateVoiceSettings: (patch: Partial<VoiceSettings>) => void;
  onUpdateWorldSettings: (patch: Partial<WorldSettings>) => void;
  onRequestMicToggle: () => void;
  onRequestNativeMicPermission?: () => void;
  onDisableMicNow: () => void;
  onPreviewVoice: (speaker: CharacterId, mood: VoiceMood) => void;
  onAddProfile: (profile: VoiceSpeakerProfile) => void;
  onDeleteProfile: (id: string) => void;
  onAddRoutine: (routine: VoiceRoutine) => void;
  onDeleteRoutine: (id: string) => void;
  onRunRoutine: (routine: VoiceRoutine) => void;
  onAddCustomCommand: (cmd: CustomVoiceCommand) => void;
  onEditCustomCommand?: (cmd: CustomVoiceCommand) => void;
  onDeleteCustomCommand: (id: string) => void;
  shortcutSuggestions?: VoiceShortcutSuggestion[];
  onApproveSuggestion?: (suggestion: VoiceShortcutSuggestion) => void;
  onDismissSuggestion?: (phrase: string) => void;
  onOpenMemories: () => void;
}

const LISTENING_MODES: Array<{ id: VoiceListeningMode; label: string; desc: string }> = [
  { id: 'push_to_talk', label: 'Push-to-Talk', desc: 'Tap Speak to record and transcribe cleanly.' },
  { id: 'wake_word', label: 'Wake Word', desc: 'Listens gently until you say your wake word (e.g. Hey Motka).' },
  { id: 'active_conversation', label: 'Active Chat', desc: 'Continuous listening while conversing with characters.' },
  { id: 'temporary_session', label: 'Temporary (90s)', desc: 'Auto-turns off microphone after 90 seconds of silence.' },
  { id: 'hands_free', label: 'Hands-Free', desc: 'Always ready voice control across the entire 3D world.' },
];

export const VoiceUniverseDrawer: React.FC<VoiceUniverseDrawerProps> = ({
  open,
  onClose,
  worldState,
  micActive,
  micRecording,
  vadLevel,
  micPermissionState = 'unknown',
  micPermissionError = null,
  lastActionFeedback,
  canUndoRoutine,
  onUndoRoutine,
  onUpdateVoiceSettings,
  onUpdateWorldSettings,
  onRequestMicToggle,
  onRequestNativeMicPermission,
  onDisableMicNow,
  onPreviewVoice,
  onAddProfile,
  onDeleteProfile,
  onAddRoutine,
  onDeleteRoutine,
  onRunRoutine,
  onAddCustomCommand,
  onEditCustomCommand,
  onDeleteCustomCommand,
  shortcutSuggestions = [],
  onApproveSuggestion,
  onDismissSuggestion,
  onOpenMemories,
}) => {
  const [tab, setTab] = useState<'listening' | 'voices' | 'profiles' | 'routines'>('listening');

  // New Profile State
  const [profName, setProfName] = useState('');
  const [profLang, setProfLang] = useState<VoiceSpeakerProfile['preferredLanguage']>('auto');
  const [profPerm, setProfPerm] = useState<'full' | 'guest'>('full');
  const [profConsent, setProfConsent] = useState(true);

  // New Routine State
  const [routName, setRoutName] = useState('');
  const [routPhrase, setRoutPhrase] = useState('');
  const [routTarget, setRoutTarget] = useState<VoiceRoutine['target']>('both');
  const [routZone, setRoutZone] = useState<ZoneId>('mall');
  const [routAct, setRoutAct] = useState<ActivityId>('shop_mall');

  // New Custom Command State + Inline Edit State
  const [cmdPhrase, setCmdPhrase] = useState('');
  const [cmdType, setCmdType] = useState<CustomVoiceCommand['actionType']>('navigate_zone');
  const [cmdParam, setCmdParam] = useState('restaurant');
  const [editingCmdId, setEditingCmdId] = useState<string | null>(null);
  const [editPhrase, setEditPhrase] = useState('');
  const [editType, setEditType] = useState<CustomVoiceCommand['actionType']>('navigate_zone');
  const [editParam, setEditParam] = useState('');

  if (!open) return null;

  const voiceOs = worldState.settings.voiceOs || DEFAULT_VOICE_SETTINGS;
  const profiles = worldState.voiceProfiles || [];
  const routines = worldState.voiceRoutines || [];
  const customCommands = worldState.customVoiceCommands || [];

  const handleCreateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = profName.trim();
    if (!clean) return;
    onAddProfile({
      id: `prof_${Date.now()}`,
      name: clean.slice(0, 28),
      preferredLanguage: profLang,
      permissionLevel: profPerm,
      speechSpeed: 1.0,
      voicePitch: 1.0,
      consentGranted: profConsent,
      createdAt: Date.now(),
    });
    setProfName('');
  };

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    const name = routName.trim();
    const phrase = routPhrase.trim().toLowerCase();
    if (!name || !phrase) return;
    const zoneLabel = WORLD_LOCATIONS.find((l) => l.id === routZone)?.labelEn || routZone;
    onAddRoutine({
      id: `routine_${Date.now()}`,
      name: name.slice(0, 36),
      triggerPhrase: phrase.slice(0, 60),
      target: routTarget,
      zone: routZone,
      activity: routAct,
      announcement: `${name} शुरू! ${zoneLabel} की तरफ चलते हैं।`,
      createdAt: Date.now(),
    });
    setRoutName('');
    setRoutPhrase('');
  };

  const handleCreateCustomCmd = (e: React.FormEvent) => {
    e.preventDefault();
    const phrase = cmdPhrase.trim().toLowerCase();
    if (!phrase) return;
    onAddCustomCommand({
      id: `cmd_${Date.now()}`,
      phrase: phrase.slice(0, 60),
      actionType: cmdType,
      target: 'both',
      param: cmdParam.trim() || 'park',
    });
    setCmdPhrase('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231812]/60 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e3ceb8] bg-[#fff8f0] text-[#34241b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ead7c3] bg-[#fdf3e7] px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#3d291e] sm:text-xl">
              Voice Universe 5.0 Studio
            </h2>
            <p className="text-xs text-[#7c5d49]">
              आवाज़ से पूरी दुनिया चलाएं · Boss &amp; Guest AI Voice System
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Voice Studio"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e3ceb8] bg-white text-[#5a3d2d] hover:bg-[#f6e8da]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ead7c3] bg-white px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            {micActive || micRecording ? (
              <Mic className="h-4 w-4 text-[#2b7a4b]" />
            ) : (
              <MicOff className="h-4 w-4 text-[#8c6b56]" />
            )}
            <span className="font-semibold text-[#3d291e]">
              {micRecording
                ? 'Recording speech...'
                : micActive
                ? `Listening (${LISTENING_MODES.find((m) => m.id === voiceOs.listeningMode)?.label})`
                : 'Microphone Muted'}
            </span>
            <div className="h-2 w-16 overflow-hidden rounded-full bg-[#efe1d3]">
              <div
                className="h-full bg-[#2b7a4b] transition-all duration-100"
                style={{ width: `${Math.round(Math.min(1, vadLevel) * 100)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {micPermissionState !== 'granted' && onRequestNativeMicPermission && (
              <button
                type="button"
                onClick={onRequestNativeMicPermission}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  micPermissionState === 'denied'
                    ? 'border border-[#e0a298] bg-[#fff0ed] text-[#9b2c20] hover:bg-[#fde2dc]'
                    : 'border border-[#e0c18b] bg-[#fff7e6] text-[#7a4b09] hover:bg-[#fcecd0]'
                }`}
              >
                {micPermissionState === 'denied' ? 'Mic Blocked · Retry' : 'Allow Phone Mic'}
              </button>
            )}
            <button
              type="button"
              onClick={onRequestMicToggle}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                micActive || micRecording
                  ? 'bg-[#2b7a4b] text-white'
                  : 'border border-[#dec7b0] bg-[#fff8f0] text-[#3d291e] hover:bg-[#f6e8da]'
              }`}
            >
              {micActive || micRecording ? 'Mic Active' : 'Enable Mic'}
            </button>
            {(micActive || micRecording || voiceOs.micConsentGranted) && (
              <button
                type="button"
                onClick={onDisableMicNow}
                className="cursor-pointer rounded-lg border border-[#dfa79c] bg-[#fff1ee] px-2.5 py-1 text-[11px] font-semibold text-[#8a352b] hover:bg-[#fde2dc]"
              >
                Disable &amp; Mute
              </button>
            )}
          </div>
        </div>

        {lastActionFeedback && (
          <div className="border-b border-[#ead7c3] bg-[#eef7f0] px-5 py-1.5 text-xs font-medium text-[#215c38]">
            Last executed: {lastActionFeedback}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#ead7c3] bg-[#faf0e4] px-4 py-2 overflow-x-auto">
          {[
            { id: 'listening', label: 'Listening & Privacy', icon: Shield },
            { id: 'voices', label: 'Voices & Language', icon: Volume2 },
            { id: 'profiles', label: 'Speaker Profiles', icon: UserCheck },
            { id: 'routines', label: 'Routines & Commands', icon: Wand2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#c8624d] text-white'
                    : 'bg-white text-[#543929] hover:bg-[#f6e8da]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'listening' && (
            <>
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#7c5d49]">
                  5 Smart Listening Modes
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {LISTENING_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateVoiceSettings({ listeningMode: m.id })}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                        voiceOs.listeningMode === m.id
                          ? 'border-[#c8624d] bg-[#fdf0ea]'
                          : 'border-[#e8d5c0] bg-white hover:bg-[#fdf6ee]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-[#3d291e]">
                        <span>{m.label}</span>
                        {voiceOs.listeningMode === m.id && (
                          <Check className="h-3.5 w-3.5 text-[#c8624d]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#7c5d49]">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#e8d5c0] bg-white p-3.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3d291e]">
                    Wake Word
                  </label>
                  <input
                    type="text"
                    value={voiceOs.wakeWord}
                    onChange={(e) => onUpdateVoiceSettings({ wakeWord: e.target.value })}
                    placeholder="Hey Motka"
                    className="mt-1 h-9 w-full rounded-lg border border-[#dec7b0] px-2.5 text-xs focus:border-[#c8624d] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3d291e]">
                    Mic Sensitivity ({Math.round(voiceOs.micSensitivity * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={voiceOs.micSensitivity}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ micSensitivity: Number(e.target.value) })
                    }
                    className="mt-2 w-full accent-[#c8624d]"
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#e8d5c0] bg-white p-3.5 text-xs">
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="font-semibold">Noise Suppression &amp; Echo Cancellation</span>
                  <input
                    type="checkbox"
                    checked={voiceOs.noiseSuppression}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ noiseSuppression: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="font-semibold">
                    Voice Interruption (Stop character speaking when you speak)
                  </span>
                  <input
                    type="checkbox"
                    checked={voiceOs.interruptOnSpeech}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ interruptOnSpeech: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between">
                  <span className="font-semibold">Offline Local Voice Engine Fallback</span>
                  <input
                    type="checkbox"
                    checked={voiceOs.offlineFallbackEnabled}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ offlineFallbackEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
              </div>

              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  micPermissionState === 'granted'
                    ? 'border-[#cbe2d0] bg-[#f3faf4] text-[#215432]'
                    : micPermissionState === 'denied'
                    ? 'border-[#eab8b0] bg-[#fdf1ef] text-[#7a2820]'
                    : 'border-[#e8d2a9] bg-[#fff9ec] text-[#6d4511]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">
                      Phone &amp; Browser Microphone Permission:{' '}
                      <span>
                        {micPermissionState === 'granted'
                          ? 'Allowed (Phone Mic Ready)'
                          : micPermissionState === 'denied'
                          ? 'Blocked on Device'
                          : micPermissionState === 'unsupported'
                          ? 'Not Supported / Insecure Origin'
                          : 'Permission Needed — Tap to Allow'}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed">
                      {micPermissionError
                        ? micPermissionError
                        : micPermissionState === 'granted'
                        ? 'Phone aur browser me Microphone permission chalu hai. Aap turant bol kar Motka & Motki se baat aur world control kar sakte hain.'
                        : micPermissionState === 'denied'
                        ? 'Android Phone Settings → Apps → Motka & Motki (ya Chrome / Site Settings) → Permissions → Microphone ko "Allow" karein, phir neeche "Retry Mic Permission" par tap karein.'
                        : 'App install karne ke baad pehli baar phone ka native Microphone popup dikhane ke liye neeche "Grant / Allow Mic Permission" par tap karein.'}
                    </p>
                  </div>
                  {onRequestNativeMicPermission && micPermissionState !== 'granted' && (
                    <button
                      type="button"
                      onClick={onRequestNativeMicPermission}
                      className="cursor-pointer rounded-lg bg-[#c8624d] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#b55440]"
                    >
                      {micPermissionState === 'denied'
                        ? 'Retry Mic Permission'
                        : 'Grant / Allow Mic Permission'}
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[#d6e5d8] bg-[#f4faf5] p-3 text-xs text-[#2b5438]">
                <p className="font-bold">Privacy &amp; Mic Consent Controls</p>
                <p className="mt-0.5 text-[11px]">
                  Microphone audio is never captured or sent before you explicitly grant permission. No raw audio recordings are stored on disk, and you can mute or revoke consent anytime with one tap.
                </p>
              </div>
            </>
          )}

          {tab === 'voices' && (
            <>
              <div className="rounded-xl border border-[#e8d5c0] bg-white p-4 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-[#3d291e]">
                    Spoken Response Language
                  </label>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(['auto', 'hindi', 'hinglish', 'english'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => onUpdateWorldSettings({ languagePref: lang })}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 font-semibold capitalize ${
                          worldState.settings.languagePref === lang
                            ? 'border-[#c8624d] bg-[#c8624d] text-white'
                            : 'border-[#e3ceb8] bg-[#fff8f0] text-[#4d3426]'
                        }`}
                      >
                        {lang === 'auto' ? 'Auto Detect' : lang}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold">
                    Voice Speed ({voiceOs.speechSpeed.toFixed(2)}x)
                  </label>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={voiceOs.speechSpeed}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ speechSpeed: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-[#c8624d]"
                  />
                </div>

                <div>
                  <label className="block font-semibold">
                    Voice Pitch ({voiceOs.voicePitch.toFixed(2)}x)
                  </label>
                  <input
                    type="range"
                    min={0.85}
                    max={1.15}
                    step={0.05}
                    value={voiceOs.voicePitch}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ voicePitch: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-[#c8624d]"
                  />
                </div>

                <div>
                  <label className="block font-semibold">
                    Voice Output Volume ({Math.round(voiceOs.voiceVolume * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={voiceOs.voiceVolume}
                    onChange={(e) =>
                      onUpdateVoiceSettings({ voiceVolume: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-[#c8624d]"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between pt-1">
                  <span className="font-semibold">Live Dialogue Subtitles</span>
                  <input
                    type="checkbox"
                    checked={worldState.settings.showSubtitles ?? true}
                    onChange={(e) =>
                      onUpdateWorldSettings({ showSubtitles: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#c8624d]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onPreviewVoice('motka', 'Happy')}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3ceb8] bg-white px-3.5 py-2 text-xs font-semibold text-[#3d291e] hover:bg-[#fdf1e6]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#c8624d]" />
                  Test {worldState.customMotka.name} Voice
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewVoice('motki', 'Happy')}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3ceb8] bg-white px-3.5 py-2 text-xs font-semibold text-[#3d291e] hover:bg-[#fdf1e6]"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#c8624d]" />
                  Test {worldState.customMotki.name} Voice
                </button>
              </div>
            </>
          )}

          {tab === 'profiles' && (
            <>
              <div className="rounded-xl border border-[#e8d5c0] bg-[#fdf5ec] p-3 text-[11px] text-[#6d4f3d]">
                Speaker profiles personalize preferred language, speech speed, and guest world-setting limits. They are strictly personalization profiles and are never used as account authentication.
              </div>

              <div className="space-y-2">
                {profiles.map((p) => {
                  const active = voiceOs.activeProfileId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                        active ? 'border-[#c8624d] bg-[#fdf0ea]' : 'border-[#e8d5c0] bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-[#3d291e]">
                          {p.name}{' '}
                          <span className="ml-1 rounded bg-[#f1e1d0] px-1.5 py-0.5 text-[10px] uppercase">
                            {p.permissionLevel}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#7c5d49]">
                          Language: {p.preferredLanguage} · Consent:{' '}
                          {p.consentGranted ? 'Granted' : 'Pending'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateVoiceSettings({ activeProfileId: p.id })}
                          className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                            active
                              ? 'bg-[#c8624d] text-white'
                              : 'border border-[#dec7b0] bg-white text-[#3d291e]'
                          }`}
                        >
                          {active ? 'Active' : 'Use'}
                        </button>
                        {p.id !== 'prof_owner' && p.id !== 'prof_sonia' && p.id !== 'prof_guest' && (
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="cursor-pointer rounded-lg p-1 text-[#9e3f35] hover:bg-[#fde9e6]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleCreateProfile}
                className="space-y-2.5 rounded-xl border border-[#e8d5c0] bg-white p-3.5 text-xs"
              >
                <div className="font-bold text-[#3d291e]">Add Speaker Profile</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    placeholder="Player Name"
                    className="h-9 rounded-lg border border-[#dec7b0] px-2.5 focus:border-[#c8624d] focus:outline-none"
                  />
                  <select
                    value={profLang}
                    onChange={(e) =>
                      setProfLang(e.target.value as VoiceSpeakerProfile['preferredLanguage'])
                    }
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    <option value="auto">Auto Language</option>
                    <option value="hindi">Hindi</option>
                    <option value="hinglish">Hinglish</option>
                    <option value="english">English</option>
                  </select>
                  <select
                    value={profPerm}
                    onChange={(e) => setProfPerm(e.target.value as 'full' | 'guest')}
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    <option value="full">Full Control</option>
                    <option value="guest">Guest (No Settings Edit)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 text-[11px] text-[#5c4030]">
                  <input
                    type="checkbox"
                    checked={profConsent}
                    onChange={(e) => setProfConsent(e.target.checked)}
                    className="accent-[#c8624d]"
                  />
                  Profile speaker consents to voice recognition
                </label>
                <button
                  type="submit"
                  className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3 py-1.5 font-semibold text-white hover:bg-[#b55440]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Profile
                </button>
              </form>
            </>
          )}

          {tab === 'routines' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#7c5d49]">
                  Voice Routines (Multi-Step Actions)
                </h3>
                <div className="flex items-center gap-2">
                  {canUndoRoutine && (
                    <button
                      type="button"
                      onClick={onUndoRoutine}
                      className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#543929] hover:bg-[#fdf1e6]"
                    >
                      <RotateCcw className="h-3 w-3 text-[#c8624d]" />
                      Undo Last Routine
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenMemories}
                    className="flex cursor-pointer items-center gap-1 rounded-lg border border-[#e3ceb8] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#543929] hover:bg-[#fdf1e6]"
                  >
                    <BookHeart className="h-3 w-3 text-[#c8624d]" />
                    Review / Reset Memories
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {routines.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-xl border border-[#e8d5c0] bg-white p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#3d291e]">{r.name}</div>
                      <div className="text-[11px] text-[#7c5d49]">
                        Say: “{r.triggerPhrase}” → {r.target} · {r.zone} · {r.activity}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onRunRoutine(r)}
                        className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#b55440]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Run
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRoutine(r.id)}
                        aria-label={`Delete routine ${r.name}`}
                        className="cursor-pointer rounded-lg p-1 text-[#9e3f35] hover:bg-[#fde9e6]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleCreateRoutine}
                className="space-y-2 rounded-xl border border-[#e8d5c0] bg-white p-3.5 text-xs"
              >
                <div className="flex items-center gap-1.5 font-bold text-[#3d291e]">
                  <Sliders className="h-3.5 w-3.5 text-[#c8624d]" />
                  <span>Create Voice Routine</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={routName}
                    onChange={(e) => setRoutName(e.target.value)}
                    placeholder="Routine name (e.g. Beach Sunset)"
                    className="h-9 rounded-lg border border-[#dec7b0] px-2.5"
                  />
                  <input
                    type="text"
                    value={routPhrase}
                    onChange={(e) => setRoutPhrase(e.target.value)}
                    placeholder="Spoken trigger (e.g. beach sunset)"
                    className="h-9 rounded-lg border border-[#dec7b0] px-2.5"
                  />
                  <select
                    value={routZone}
                    onChange={(e) => setRoutZone(e.target.value as ZoneId)}
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    {WORLD_LOCATIONS.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.labelEn}
                      </option>
                    ))}
                  </select>
                  <select
                    value={routAct}
                    onChange={(e) => setRoutAct(e.target.value as ActivityId)}
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    {Object.entries(ACTIVITY_META).map(([id, meta]) => (
                      <option key={id} value={id}>
                        {meta.labelEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={routTarget}
                    onChange={(e) => setRoutTarget(e.target.value as VoiceRoutine['target'])}
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    <option value="both">Both Characters</option>
                    <option value="motka">Motka Only</option>
                    <option value="motki">Motki Only</option>
                  </select>
                  <button
                    type="submit"
                    className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#c8624d] px-3 py-1.5 font-semibold text-white hover:bg-[#b55440]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Save Routine
                  </button>
                </div>
              </form>

              {/* User-Approved Smart Voice Suggestions */}
              {shortcutSuggestions.length > 0 && (
                <div className="space-y-2 rounded-xl border border-[#e3ceb8] bg-[#fdf5ec] p-3">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#7c5d49]">
                    Suggested Voice Shortcuts (Approve Before Saving)
                  </div>
                  {shortcutSuggestions.map((sugg) => (
                    <div
                      key={sugg.phrase}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e8d5c0] bg-white px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#3d291e]">“{sugg.phrase}”</span>{' '}
                        <span className="text-[#7c5d49]">
                          (spoken {sugg.count}x → {sugg.label})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onApproveSuggestion?.(sugg)}
                          className="flex cursor-pointer items-center gap-1 rounded-lg bg-[#2b7a4b] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#22613b]"
                        >
                          <Check className="h-3 w-3" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismissSuggestion?.(sugg.phrase)}
                          className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-2 py-1 text-[11px] font-semibold text-[#6d4f3d] hover:bg-[#f6e8da]"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Custom Voice Commands (Add / Edit / Delete) */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#7c5d49]">
                  Custom Voice Shortcuts
                </h4>
                {customCommands.map((c) => {
                  const isEditing = editingCmdId === c.id;
                  if (isEditing) {
                    return (
                      <div
                        key={c.id}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-[#c8624d] bg-[#fdf5ec] p-2.5 text-xs sm:grid-cols-4"
                      >
                        <input
                          type="text"
                          value={editPhrase}
                          onChange={(e) => setEditPhrase(e.target.value)}
                          className="h-8 rounded-lg border border-[#dec7b0] bg-white px-2"
                        />
                        <select
                          value={editType}
                          onChange={(e) =>
                            setEditType(e.target.value as CustomVoiceCommand['actionType'])
                          }
                          className="h-8 rounded-lg border border-[#dec7b0] bg-white px-2"
                        >
                          <option value="navigate_zone">Go to Location</option>
                          <option value="start_activity">Start Activity</option>
                          <option value="camera_control">Camera Mode</option>
                          <option value="take_screenshot">Take Photo</option>
                          <option value="open_ui">Open Drawer</option>
                        </select>
                        <input
                          type="text"
                          value={editParam}
                          onChange={(e) => setEditParam(e.target.value)}
                          className="h-8 rounded-lg border border-[#dec7b0] bg-white px-2"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!editPhrase.trim()) return;
                              onEditCustomCommand?.({
                                ...c,
                                phrase: editPhrase.trim(),
                                actionType: editType,
                                param: editParam.trim() || c.param,
                              });
                              setEditingCmdId(null);
                            }}
                            className="flex-1 cursor-pointer rounded-lg bg-[#2b7a4b] px-2 py-1 font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCmdId(null)}
                            className="cursor-pointer rounded-lg border border-[#dec7b0] bg-white px-2 py-1 font-semibold text-[#543929]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-[#e8d5c0] bg-white px-3 py-2 text-xs"
                    >
                      <span>
                        “<strong>{c.phrase}</strong>” → {c.actionType} ({c.param})
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onEditCustomCommand && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCmdId(c.id);
                              setEditPhrase(c.phrase);
                              setEditType(c.actionType);
                              setEditParam(c.param);
                            }}
                            className="cursor-pointer rounded px-2 py-0.5 text-[11px] font-semibold text-[#543929] hover:bg-[#f6e8da]"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteCustomCommand(c.id)}
                          aria-label={`Delete shortcut ${c.phrase}`}
                          className="cursor-pointer rounded p-1 text-[#9e3f35] hover:bg-[#fde9e6]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                <form
                  onSubmit={handleCreateCustomCmd}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-[#e8d5c0] bg-white p-3 text-xs sm:grid-cols-4"
                >
                  <input
                    type="text"
                    value={cmdPhrase}
                    onChange={(e) => setCmdPhrase(e.target.value)}
                    placeholder="Phrase (e.g. go pizza)"
                    className="h-9 rounded-lg border border-[#dec7b0] px-2.5"
                  />
                  <select
                    value={cmdType}
                    onChange={(e) =>
                      setCmdType(e.target.value as CustomVoiceCommand['actionType'])
                    }
                    className="h-9 rounded-lg border border-[#dec7b0] bg-white px-2"
                  >
                    <option value="navigate_zone">Go to Location</option>
                    <option value="start_activity">Start Activity</option>
                    <option value="camera_control">Camera Mode</option>
                    <option value="take_screenshot">Take Photo</option>
                    <option value="open_ui">Open Drawer</option>
                  </select>
                  <input
                    type="text"
                    value={cmdParam}
                    onChange={(e) => setCmdParam(e.target.value)}
                    placeholder="Value (e.g. restaurant)"
                    className="h-9 rounded-lg border border-[#dec7b0] px-2.5"
                  />
                  <button
                    type="submit"
                    className="cursor-pointer rounded-lg bg-[#c8624d] px-3 font-semibold text-white hover:bg-[#b55440]"
                  >
                    Add Shortcut
                  </button>
                </form>
              </div>

              {/* Natural Voice Control Examples */}
              <div className="space-y-1.5 rounded-xl border border-[#e8d5c0] bg-[#fdf5ec] p-3 text-[11px] text-[#5c4030]">
                <div className="font-bold text-[#3d291e]">
                  One Voice — Try Natural Hindi, Hinglish &amp; English Commands:
                </div>
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  <li>• “मोटका घर से गाड़ी निकाले, मोटकी को बुलाए, फिर दोनों मॉल जाएँ”</li>
                  <li>• “शहर में मेला लगाओ” / “पार्क में कार्यक्रम आयोजित करो”</li>
                  <li>• “मेरे लिए एक सुंदर घर तैयार करो” / “Lights on / Party lights”</li>
                  <li>• “सभी लोग मेरे घर पर इकट्ठा हो जाओ” / “सभी अपना परिचय दो”</li>
                  <li>• “मोटका गाड़ी लेकर आओ” / “रेलवे स्टेशन गाड़ी से ले चलो”</li>
                  <li>• “Cancel plan” / “Pause plan” / “Resume previous task”</li>
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
