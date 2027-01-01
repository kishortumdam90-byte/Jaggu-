import type { VoiceListeningMode } from '../types/world';
import { safeFetchJson } from '../services/apiBase';

export type VoiceCaptureStage =
  | 'idle'
  | 'listening'
  | 'waiting_speech'
  | 'hearing_speech'
  | 'transcribing';

export type MicPermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported' | 'unknown';

export async function queryMicPermissionState(): Promise<MicPermissionState> {
  if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (status.state === 'granted' || status.state === 'prompt' || status.state === 'denied') {
        return status.state;
      }
    }
  } catch {
    // Some WebViews / iOS Safari do not implement permissions.query('microphone')
  }
  return 'unknown';
}

export function watchMicPermissionState(
  onChange: (state: MicPermissionState) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  let cancelled = false;
  let permStatus: PermissionStatus | null = null;
  let handler: (() => void) | null = null;

  void (async () => {
    try {
      if (!navigator?.permissions?.query) {
        if (!cancelled) {
          onChange(
            typeof navigator?.mediaDevices?.getUserMedia === 'function' ? 'unknown' : 'unsupported',
          );
        }
        return;
      }
      permStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      if (cancelled) return;
      const emit = () => {
        if (cancelled || !permStatus) return;
        const st = permStatus.state;
        onChange(st === 'granted' || st === 'prompt' || st === 'denied' ? st : 'unknown');
      };
      emit();
      handler = emit;
      permStatus.addEventListener?.('change', handler);
    } catch {
      if (!cancelled) {
        onChange(
          typeof navigator?.mediaDevices?.getUserMedia === 'function' ? 'unknown' : 'unsupported',
        );
      }
    }
  })();

  return () => {
    cancelled = true;
    if (permStatus && handler) {
      permStatus.removeEventListener?.('change', handler);
    }
  };
}

function formatMicError(err: unknown): { message: string; blocked: boolean } {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return {
      message: 'Microphone sirf HTTPS ya installed secure app me kaam karta hai.',
      blocked: true,
    };
  }
  const name = err instanceof DOMException || err instanceof Error ? err.name : '';
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    name === 'SecurityError' ||
    /denied|not allowed|permission/i.test(rawMsg)
  ) {
    return {
      message:
        'Phone/Browser me Microphone permission blocked hai. Phone Settings → Apps → Motka & Motki (ya Site Settings) → Permissions → Microphone ko Allow karein.',
      blocked: true,
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      message: 'Is phone/device par koi working microphone nahi mila.',
      blocked: false,
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      message: 'Microphone kisi doosre app me busy hai. Call/recorder band karke dobara try karein.',
      blocked: false,
    };
  }
  return {
    message: 'Microphone start nahi ho paaya. Phone settings me Microphone permission check karein.',
    blocked: false,
  };
}

export interface VoiceStatusSnapshot {
  active: boolean;
  recording: boolean;
  transcribing: boolean;
  stage: VoiceCaptureStage;
  vadLevel: number;
  wakeWordArmed: boolean;
  interimText: string;
}

export interface VoiceInputCallbacks {
  onStatusChange?: (status: VoiceStatusSnapshot) => void;
  onVoiceActivityStart?: () => void;
  onTranscriptReady: (transcript: string, source: 'speech_api' | 'gemini_stt') => void;
  onError?: (message: string) => void;
  onPermissionChange?: (state: MicPermissionState) => void;
  onPermissionDenied?: (detail: string) => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((ev: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c)) return c;
    } catch {
      // ignore
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Modular Voice Input Manager + Speech Recognition Engine:
 * - Supports Push-to-Talk (with automatic end-of-speech silence stop), Wake Word,
 *   Active Conversation, Temporary Session, and Hands-Free modes.
 * - Uses WebAudio AnalyserNode for real-time Voice Activity Detection (VAD),
 *   speaker-echo barge-in protection (never kills Motka/Motki's own TTS reply!),
 *   and automatic VAD-driven MediaRecorder -> Gemini 3.5 Transcribe fallback whenever
 *   browser SpeechRecognition is unavailable or encounters 'audio-capture' / 'network' issues.
 */
export class VoiceInputManager {
  private callbacks: VoiceInputCallbacks;
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private vadTimer: number | null = null;
  private recognition: BrowserSpeechRecognition | null = null;
  private recorder: MediaRecorder | null = null;
  private recordChunks: Blob[] = [];

  private active = false;
  private recording = false;
  private transcribing = false;
  private disposed = false;
  private mode: VoiceListeningMode = 'push_to_talk';
  private languagePref: 'auto' | 'hindi' | 'hinglish' | 'english' = 'auto';
  private wakeWord = 'hey motka';
  private sensitivity = 0.45;
  private noiseSuppression = true;
  private interruptOnSpeech = true;

  private wakeTriggeredUntil = 0;
  private tempExpiresAt = 0;
  private lastVadTriggerAt = 0;
  private vadLevel = 0;
  private interimText = '';

  // Speaker echo guard (prevents AI TTS audio from interrupting itself or re-transcribing)
  private agentSpeaking = false;
  private agentSpokeAt = 0;
  private agentStoppedAt = 0;
  private loudBargeStreak = 0;

  // Auto-silence detection for hands-free & push-to-talk
  private recordingStartedAt = 0;
  private speechHeardInRecording = false;
  private silenceSinceAt = 0;
  private recordingFromAutoVad = false;
  private speechApiBroken = false;

  constructor(callbacks: VoiceInputCallbacks) {
    this.callbacks = callbacks;
  }

  public setAgentSpeaking(speaking: boolean) {
    if (speaking) {
      this.agentSpeaking = true;
      this.agentSpokeAt = Date.now();
      this.loudBargeStreak = 0;
    } else if (this.agentSpeaking) {
      this.agentSpeaking = false;
      this.agentStoppedAt = Date.now();
      this.loudBargeStreak = 0;
    }
  }

  private isInEchoCooldown(): boolean {
    if (this.agentSpeaking) return true;
    return Date.now() - this.agentStoppedAt < 550;
  }

  public configure(opts: {
    mode: VoiceListeningMode;
    wakeWord: string;
    sensitivity: number;
    noiseSuppression: boolean;
    interruptOnSpeech: boolean;
    language?: 'auto' | 'hindi' | 'hinglish' | 'english';
  }) {
    const modeChanged = this.mode !== opts.mode;
    const nextLang = opts.language || 'auto';
    const langChanged = this.languagePref !== nextLang;
    this.mode = opts.mode;
    this.languagePref = nextLang;
    this.wakeWord = opts.wakeWord.trim().toLowerCase() || 'hey motka';
    this.sensitivity = Math.min(1, Math.max(0.1, opts.sensitivity));
    this.noiseSuppression = opts.noiseSuppression;
    this.interruptOnSpeech = opts.interruptOnSpeech;

    if (this.active && (modeChanged || langChanged)) {
      if (this.mode === 'push_to_talk') {
        this.stopContinuousListening();
      } else {
        this.speechApiBroken = false;
        this.startRecognitionLoop();
      }
    }
    this.emitStatus();
  }

  private computeStage(): VoiceCaptureStage {
    if (this.transcribing) return 'transcribing';
    if (this.recording) {
      return this.speechHeardInRecording ? 'hearing_speech' : 'waiting_speech';
    }
    if (this.active) return 'listening';
    return 'idle';
  }

  private emitStatus() {
    this.callbacks.onStatusChange?.({
      active: this.active,
      recording: this.recording,
      transcribing: this.transcribing,
      stage: this.computeStage(),
      vadLevel: this.vadLevel,
      wakeWordArmed:
        this.mode === 'wake_word' && this.active && Date.now() > this.wakeTriggeredUntil,
      interimText: this.interimText,
    });
  }

  private getSpeechThreshold(): number {
    // Higher sensitivity slider => lower RMS threshold so quieter voices are caught reliably
    return Math.max(0.012, (1.08 - this.sensitivity) * 0.065);
  }

  private async ensureStreamAndVad(): Promise<MediaStream | null> {
    if (this.stream && this.stream.getAudioTracks().some((t) => t.readyState === 'live')) {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume().catch(() => {});
      }
      return this.stream;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onPermissionChange?.('unsupported');
      this.callbacks.onError?.('Microphone is not supported in this browser or WebView.');
      return null;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: this.noiseSuppression,
        autoGainControl: true,
      },
    });
    this.callbacks.onPermissionChange?.('granted');
    this.stream = stream;

    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AC) {
      const ctx = new AC();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      this.audioCtx = ctx;
      this.analyser = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      if (this.vadTimer !== null) window.clearInterval(this.vadTimer);

      this.vadTimer = window.setInterval(() => {
        if (!this.analyser || (!this.active && !this.recording)) return;
        this.analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        this.vadLevel = Math.min(1, rms * 6.5);
        const threshold = this.getSpeechThreshold();
        const now = Date.now();

        // 1. Speaker Echo Guard + Genuine User Barge-In
        if (this.agentSpeaking) {
          const pastGrace = now - this.agentSpokeAt > 650;
          const bargeThreshold = Math.max(0.065, threshold * 2.5);
          if (this.interruptOnSpeech && pastGrace && rms > bargeThreshold) {
            this.loudBargeStreak++;
            if (this.loudBargeStreak >= 2 && now - this.lastVadTriggerAt > 900) {
              this.lastVadTriggerAt = now;
              this.loudBargeStreak = 0;
              this.callbacks.onVoiceActivityStart?.();
            }
          } else {
            this.loudBargeStreak = 0;
          }
        } else if (rms > threshold && !this.recording && this.interruptOnSpeech && !this.isInEchoCooldown()) {
          if (now - this.lastVadTriggerAt > 900) {
            this.lastVadTriggerAt = now;
            this.callbacks.onVoiceActivityStart?.();
          }
        }

        // 2. Auto-Stop on End-of-Speech Silence while recording
        if (this.recording && this.recorder) {
          const elapsed = now - this.recordingStartedAt;
          if (rms > threshold && !this.agentSpeaking) {
            this.speechHeardInRecording = true;
            this.silenceSinceAt = 0;
          } else if (this.speechHeardInRecording) {
            if (!this.silenceSinceAt) this.silenceSinceAt = now;
            const silenceMs = this.recordingFromAutoVad ? 1150 : 1300;
            if (now - this.silenceSinceAt >= silenceMs && elapsed >= 650) {
              this.stopActiveRecording();
              return;
            }
          } else if (!this.recordingFromAutoVad && elapsed >= 7500) {
            // Manual Push-to-Talk timed out with no speech detected
            this.stopActiveRecording();
            return;
          }

          if (elapsed >= 16_000) {
            this.stopActiveRecording();
            return;
          }
        }

        // 3. Continuous mode VAD-Segment Recorder fallback when Browser SpeechRecognition is unavailable/broken
        if (
          this.active &&
          !this.recording &&
          !this.transcribing &&
          this.mode !== 'push_to_talk' &&
          this.shouldUseVadRecorderFallback() &&
          !this.isInEchoCooldown() &&
          rms > threshold
        ) {
          void this.startRecordingInternal(true);
        }

        // 4. Temporary session expiry
        if (this.mode === 'temporary_session' && this.tempExpiresAt > 0 && now > this.tempExpiresAt) {
          this.disableMicrophone();
          return;
        }

        this.emitStatus();
      }, 110);
    }
    return stream;
  }

  private shouldUseVadRecorderFallback(): boolean {
    return this.speechApiBroken || !getSpeechRecognitionCtor();
  }

  public async startContinuousListening(): Promise<boolean> {
    if (this.disposed) return false;
    try {
      const stream = await this.ensureStreamAndVad();
      if (!stream) return false;
      this.active = true;
      this.speechApiBroken = !getSpeechRecognitionCtor();
      if (this.mode === 'temporary_session') {
        this.tempExpiresAt = Date.now() + 90_000;
      } else {
        this.tempExpiresAt = 0;
      }
      this.startRecognitionLoop();
      this.emitStatus();
      return true;
    } catch (err) {
      const info = formatMicError(err);
      if (info.blocked) {
        this.callbacks.onPermissionChange?.('denied');
        this.callbacks.onPermissionDenied?.(info.message);
      }
      this.callbacks.onError?.(info.message);
      this.disableMicrophone();
      return false;
    }
  }

  public async requestMicAccessExplicitly(): Promise<{
    granted: boolean;
    state: MicPermissionState;
    errorMessage?: string;
  }> {
    if (typeof window === 'undefined' || !navigator?.mediaDevices?.getUserMedia) {
      this.callbacks.onPermissionChange?.('unsupported');
      return {
        granted: false,
        state: 'unsupported',
        errorMessage: 'Microphone API is not available in this browser/WebView.',
      };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: this.noiseSuppression,
          autoGainControl: true,
        },
      });
      // Release temporary probe stream cleanly if we aren't actively capturing
      if (!this.active && !this.recording) {
        stream.getTracks().forEach((t) => t.stop());
      } else if (!this.stream) {
        this.stream = stream;
      }
      this.callbacks.onPermissionChange?.('granted');
      return { granted: true, state: 'granted' };
    } catch (err) {
      const info = formatMicError(err);
      const state: MicPermissionState = info.blocked ? 'denied' : await queryMicPermissionState();
      this.callbacks.onPermissionChange?.(state);
      if (info.blocked) {
        this.callbacks.onPermissionDenied?.(info.message);
      }
      this.callbacks.onError?.(info.message);
      return { granted: false, state, errorMessage: info.message };
    }
  }

  private startRecognitionLoop() {
    this.stopRecognitionOnly();
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor || !this.active || this.mode === 'push_to_talk' || this.speechApiBroken) return;

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = this.languagePref === 'english' ? 'en-IN' : 'hi-IN';

      rec.onresult = (ev) => {
        if (this.isInEchoCooldown()) return;
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const item = ev.results[i];
          const text = String(item[0]?.transcript || '').trim();
          if (!text) continue;
          if (item.isFinal) {
            this.interimText = '';
            this.handleRecognizedPhrase(text, 'speech_api');
          } else {
            interim = text;
          }
        }
        this.interimText = interim;
        this.emitStatus();
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          const msg =
            'Phone/Browser me Microphone permission blocked hai. Phone Settings → Apps → Motka & Motki → Permissions → Microphone ko Allow karein.';
          this.callbacks.onPermissionChange?.('denied');
          this.callbacks.onPermissionDenied?.(msg);
          this.callbacks.onError?.(msg);
          this.disableMicrophone();
        } else if (ev.error === 'audio-capture' || ev.error === 'network' || ev.error === 'language-not-supported') {
          // Android/iframe Web Speech conflicts or offline Speech API failure -> cleanly fall back to VAD Recorder + Gemini STT!
          this.speechApiBroken = true;
          this.stopRecognitionOnly();
          this.emitStatus();
        }
      };

      rec.onend = () => {
        if (
          this.active &&
          !this.disposed &&
          this.mode !== 'push_to_talk' &&
          !this.recording &&
          !this.speechApiBroken
        ) {
          window.setTimeout(() => {
            if (
              this.active &&
              !this.disposed &&
              this.mode !== 'push_to_talk' &&
              !this.speechApiBroken
            ) {
              this.startRecognitionLoop();
            }
          }, 260);
        }
      };

      rec.start();
      this.recognition = rec;
    } catch {
      this.speechApiBroken = true;
    }
  }

  private handleRecognizedPhrase(phrase: string, source: 'speech_api' | 'gemini_stt') {
    const clean = phrase.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();

    if (this.mode === 'wake_word') {
      const wakeVariants = [this.wakeWord, 'hey motka', 'motka', 'motki', 'मोटका', 'मोटकी'];
      const matchedWake = wakeVariants.find((w) => w && lower.includes(w));
      if (!matchedWake && Date.now() > this.wakeTriggeredUntil) {
        return;
      }
      this.wakeTriggeredUntil = Date.now() + 14_000;
      const stripped = matchedWake
        ? clean.replace(new RegExp(matchedWake.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim()
        : clean;
      if (stripped.length >= 2) {
        this.callbacks.onTranscriptReady(stripped, source);
      } else {
        this.callbacks.onVoiceActivityStart?.();
      }
      return;
    }

    if (this.mode === 'temporary_session') {
      this.tempExpiresAt = Date.now() + 90_000;
    }
    this.callbacks.onTranscriptReady(clean, source);
  }

  private stopActiveRecording() {
    if (this.recording && this.recorder) {
      try {
        if (this.recorder.state !== 'inactive') {
          this.recorder.stop();
        }
      } catch {
        this.recording = false;
      }
      this.emitStatus();
    }
  }

  private async startRecordingInternal(fromAutoVad: boolean): Promise<'started' | 'error'> {
    if (this.recording || this.transcribing) return 'started';
    try {
      const stream = await this.ensureStreamAndVad();
      if (!stream) return 'error';
      if (typeof MediaRecorder === 'undefined') {
        this.callbacks.onError?.('Voice recording is not supported in this browser.');
        return 'error';
      }

      const chosenMime = pickSupportedRecorderMime();
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);
      const effectiveMime = (recorder.mimeType || chosenMime || 'audio/webm').split(';')[0].trim();

      this.recordChunks = [];
      this.recordingStartedAt = Date.now();
      this.speechHeardInRecording = fromAutoVad;
      this.silenceSinceAt = 0;
      this.recordingFromAutoVad = fromAutoVad;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.recordChunks.push(ev.data);
      };

      recorder.onstop = async () => {
        const chunks = this.recordChunks;
        const hadSpeech = this.speechHeardInRecording;
        const wasAutoVad = this.recordingFromAutoVad;
        this.recordChunks = [];
        this.recording = false;
        this.recorder = null;

        const blob = new Blob(chunks, { type: effectiveMime || 'audio/webm' });
        if (this.mode === 'push_to_talk' && !this.active) {
          this.releaseAudioStream();
        }

        if (blob.size < 450 || (!hadSpeech && !wasAutoVad && blob.size < 2500)) {
          this.emitStatus();
          if (!wasAutoVad && !hadSpeech) {
            this.callbacks.onError?.('Awaaz sunai nahi di — Mic dabakar thoda clear bolein.');
          }
          return;
        }

        if (!navigator.onLine) {
          this.emitStatus();
          this.callbacks.onError?.(
            'Offline mode: continuous Speech API ya neeche text box use karein.',
          );
          return;
        }

        this.transcribing = true;
        this.emitStatus();
        try {
          const audioBase64 = await blobToBase64(blob);
          const result = await safeFetchJson<{ text?: string; error?: string }>(
            '/api/transcribe',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64, mimeType: effectiveMime }),
            },
            14_000,
          );
          if (!result.ok || !result.data) {
            const bridge = window.AndroidBridge || window.ChocoAndroidBridge;
            if (!wasAutoVad && bridge?.startVoiceInput) {
              window.__motkaNativeVoiceResult = (spoken: string) => {
                const cleanNative = (spoken || '').trim();
                if (cleanNative) this.callbacks.onTranscriptReady(cleanNative, 'speech_api');
              };
              const started = bridge.startVoiceInput(
                this.languagePref === 'english' ? 'en-IN' : 'hi-IN',
              );
              if (started) return;
            }
            if (!wasAutoVad) {
              this.callbacks.onError?.(
                'Voice clear nahi sunai di — Mic dabakar paas se bolein ya neeche type karein.',
              );
            }
            return;
          }
          const clean = (result.data.text || '').trim();
          if (clean) {
            if (wasAutoVad) {
              this.handleRecognizedPhrase(clean, 'gemini_stt');
            } else {
              this.callbacks.onTranscriptReady(clean, 'gemini_stt');
            }
          } else if (!wasAutoVad) {
            this.callbacks.onError?.('Awaaz thodi dheemi thi — kripya thoda zor se bolein.');
          }
        } catch {
          this.callbacks.onError?.('Voice samajhne me samay laga — kripya dobara koshish karein.');
        } finally {
          this.transcribing = false;
          this.emitStatus();
        }
      };

      this.recorder = recorder;
      recorder.start(250);
      this.recording = true;
      if (!fromAutoVad) {
        this.callbacks.onVoiceActivityStart?.();
      }
      this.emitStatus();
      return 'started';
    } catch (err) {
      this.recording = false;
      this.recorder = null;
      const info = formatMicError(err);
      if (info.blocked) {
        this.callbacks.onPermissionChange?.('denied');
        this.callbacks.onPermissionDenied?.(info.message);
      }
      this.callbacks.onError?.(info.message);
      this.emitStatus();
      return 'error';
    }
  }

  public async togglePushToTalkRecording(): Promise<'started' | 'stopped' | 'error'> {
    if (this.recording && this.recorder) {
      this.speechHeardInRecording = true; // honor explicit manual stop even for short phrases
      this.stopActiveRecording();
      return 'stopped';
    }
    return this.startRecordingInternal(false);
  }

  private stopRecognitionOnly() {
    if (this.recognition) {
      try {
        this.recognition.onend = null;
        this.recognition.abort();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
  }

  private stopContinuousListening() {
    this.active = false;
    this.stopRecognitionOnly();
    this.interimText = '';
    this.emitStatus();
  }

  private releaseAudioStream() {
    if (this.vadTimer !== null) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    this.vadLevel = 0;
  }

  public disableMicrophone() {
    if (this.recording && this.recorder) {
      try {
        this.recordChunks = [];
        this.recorder.onstop = null;
        if (this.recorder.state !== 'inactive') {
          this.recorder.stop();
        }
      } catch {
        // ignore
      }
      this.recording = false;
      this.recorder = null;
    }
    this.transcribing = false;
    this.stopContinuousListening();
    this.releaseAudioStream();
    this.emitStatus();
  }

  public dispose() {
    this.disposed = true;
    this.disableMicrophone();
  }
}
