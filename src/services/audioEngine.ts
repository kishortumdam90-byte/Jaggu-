import type { CharacterId } from '../types/world';

export type VoiceSpeakerKind = CharacterId | 'npc';

/**
 * Cozy Web Audio Engine:
 * - Plays Gemini 3.8 / Gemini 4 Live TTS WAV voice clips with live AnalyserNode RMS for 3D lip-sync!
 * - Procedural warm pentatonic music-box ambient loop (zero external MP3 dependencies).
 * - Soft UI & emotion sound effects + instant voice interruption support.
 */
export class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private analyserData: Uint8Array<ArrayBuffer> | null = null;
  private speakingSpeaker: VoiceSpeakerKind | null = null;
  private currentEndResolve: (() => void) | null = null;
  private masterVolume = 0.78;
  private musicEnabled = true;
  private sfxEnabled = true;
  private ambienceEnabled = true;
  private isUnlocked = false;
  private musicStep = 0;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private lofiBuffer: AudioBuffer | null = null;
  private lofiLoading = false;
  private lofiSource: AudioBufferSourceNode | null = null;
  private lofiGain: GainNode | null = null;
  private hdWeatherBuffers = new Map<'rain' | 'meadow', AudioBuffer>();
  private hdWeatherLoading = new Set<'rain' | 'meadow'>();
  private activeWeatherMode: 'rain' | 'meadow' | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyserData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.analyser.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.isUnlocked = true;
    return this.ctx;
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume();
    }
    if (this.musicEnabled) this.startMusic();
  }

  public setConfig(opts: {
    volume?: number;
    musicEnabled?: boolean;
    sfxEnabled?: boolean;
    ambienceEnabled?: boolean;
  }) {
    if (opts.volume !== undefined) {
      this.masterVolume = opts.volume;
      if (this.masterGain) {
        this.masterGain.gain.value = opts.volume;
      }
    }
    if (opts.musicEnabled !== undefined) {
      this.musicEnabled = opts.musicEnabled;
      if (this.musicEnabled && this.isUnlocked) this.startMusic();
      else this.stopMusic();
    }
    if (opts.sfxEnabled !== undefined) {
      this.sfxEnabled = opts.sfxEnabled;
    }
    if (opts.ambienceEnabled !== undefined) {
      this.ambienceEnabled = opts.ambienceEnabled;
      if (!this.ambienceEnabled && this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
    }
  }

  private async loadWavBuffer(url: string): Promise<AudioBuffer | null> {
    if (!this.ctx || typeof fetch === 'undefined') return null;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (!this.ctx) return null;
      return await this.ctx.decodeAudioData(arr);
    } catch {
      return null;
    }
  }

  public startMusic() {
    if (!this.musicEnabled || !this.ctx || !this.masterGain) return;
    if (!this.lofiBuffer && !this.lofiLoading) {
      this.lofiLoading = true;
      void this.loadWavBuffer('/hd-world-assets/audio/villa_cozy_lofi.wav').then((buf) => {
        this.lofiLoading = false;
        if (!buf) return;
        this.lofiBuffer = buf;
        if (this.musicEnabled && this.ctx && this.masterGain && !this.lofiSource) {
          this.stopMusic();
          this.startMusic();
        }
      });
    }
    if (this.lofiBuffer && !this.lofiSource && this.ctx.state === 'running') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.lofiBuffer;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(this.speakingSpeaker ? 0.04 : 0.085, this.ctx.currentTime);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(0);
      this.lofiSource = src;
      this.lofiGain = g;
      return;
    }
    if (this.musicTimer !== null || this.lofiSource) return;
    // Gentle cozy music-box notes fallback while studio WAV decodes
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 698.46, 880.0, 698.46,
      493.88, 587.33, 783.99, 587.33,
      523.25, 659.25, 783.99, 1046.5,
    ];
    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const freq = melody[this.musicStep % melody.length];
      this.musicStep++;
      const gainLevel = this.speakingSpeaker ? 0.018 : 0.036;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.4);
    }, 1150);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.lofiSource) {
      try {
        this.lofiSource.stop();
      } catch {
        // ignore
      }
      this.lofiSource = null;
      this.lofiGain = null;
    }
  }

  public playSfx(
    kind: 'pop' | 'heart' | 'chime' | 'photo' | 'thunder' | 'horn' | 'jump' | 'pickup' | 'boost' | 'stunt' | 'announcement',
  ) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    if (kind === 'announcement') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        g.gain.setValueAtTime(0.06, now + idx * 0.11);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.35);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.38);
      });
      return;
    }

    if (kind === 'pickup') {
      [587.33, 880, 1174.66].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        g.gain.setValueAtTime(0.09, now + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.22);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.24);
      });
      return;
    }

    if (kind === 'stunt') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.06);
        g.gain.setValueAtTime(0.11, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.42);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + idx * 0.06);
        osc.stop(now + idx * 0.06 + 0.45);
      });
      return;
    }

    if (kind === 'boost') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.22);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
      return;
    }

    if (kind === 'horn') {
      for (const freq of [392, 493.88]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.08, now + 0.02);
        g.gain.setValueAtTime(0.08, now + 0.24);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.36);
      }
      return;
    }

    if (kind === 'jump') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (kind === 'thunder') {
      const dur = 1.4;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      return;
    }

    if (kind === 'photo') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    const freqs =
      kind === 'heart'
        ? [523.25, 659.25, 783.99]
        : kind === 'chime'
        ? [659.25, 987.77]
        : [440, 587.33];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.0001, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.3);
    });
  }

  private speechEndResolve: (() => void) | null = null;
  private speechFallbackStartedAt = 0;

  public stopSpeaking() {
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
      } catch {
        // ignore
      }
      this.currentSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined') {
      try {
        (window.AndroidBridge || window.ChocoAndroidBridge)?.stopSpeaking?.();
        window.__motkaNativeTtsDone = undefined;
      } catch {
        // ignore
      }
    }
    this.speakingSpeaker = null;
    if (this.currentEndResolve) {
      const r = this.currentEndResolve;
      this.currentEndResolve = null;
      r();
    }
    if (this.speechEndResolve) {
      const r = this.speechEndResolve;
      this.speechEndResolve = null;
      r();
    }
  }

  public async playVoiceWav(
    audioBase64: string,
    speaker: VoiceSpeakerKind,
    playbackRate = 1.0,
    voiceVolume = 1.0,
    fallbackText = '',
    voicePitch = 1.0,
  ): Promise<void> {
    this.stopSpeaking();
    const ctx = this.ensureContext();
    if (!audioBase64) {
      await this.playBrowserSpeechFallback(fallbackText, speaker, playbackRate, voiceVolume, voicePitch);
      return;
    }

    if (!ctx || !this.analyser) {
      await this.playBrowserSpeechFallback(fallbackText, speaker, playbackRate, voiceVolume, voicePitch);
      return;
    }
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }

    try {
      const binary = atob(audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      return new Promise<void>((resolve) => {
        const source = ctx.createBufferSource();
        const speakerGain = ctx.createGain();
        speakerGain.gain.value = Math.min(1.2, Math.max(0.15, voiceVolume));
        source.buffer = decoded;
        source.playbackRate.value = Math.min(1.25, Math.max(0.75, playbackRate));
        if ('detune' in source && Math.abs(voicePitch - 1.0) > 0.01) {
          source.detune.value = Math.max(-300, Math.min(300, (voicePitch - 1.0) * 1000));
        }
        source.connect(speakerGain);
        speakerGain.connect(this.analyser!);
        this.currentSource = source;
        this.speakingSpeaker = speaker;
        this.currentEndResolve = resolve;

        source.onended = () => {
          speakerGain.disconnect();
          if (this.currentSource === source) {
            this.currentSource = null;
            this.speakingSpeaker = null;
          }
          if (this.currentEndResolve === resolve) {
            this.currentEndResolve = null;
          }
          resolve();
        };
        source.start(0);
      });
    } catch {
      await this.playBrowserSpeechFallback(fallbackText, speaker, playbackRate, voiceVolume, voicePitch);
    }
  }

  private playBrowserSpeechFallback(
    text: string,
    speaker: VoiceSpeakerKind,
    playbackRate: number,
    volume: number,
    voicePitch = 1.0,
  ): Promise<void> {
    if (typeof window === 'undefined' || !text) {
      return Promise.resolve();
    }

    const basePitch =
      speaker === 'motka'
        ? 0.92
        : speaker === 'motki'
        ? 1.15
        : speaker === 'choco'
        ? 1.08
        : speaker === 'jaggu'
        ? 1.0
        : 1.02;
    const finalPitch = Math.min(1.5, Math.max(0.7, basePitch * voicePitch));
    const finalRate = Math.min(1.15, Math.max(0.75, playbackRate * 0.96));

    // 1. Native Android APK TextToSpeech (System WebView speechSynthesis is silent on Android!)
    const androidBridge = window.AndroidBridge || window.ChocoAndroidBridge;
    if (androidBridge?.speakText) {
      return new Promise<void>((resolve) => {
        let settled = false;
        let safetyTimer = 0;
        const finish = () => {
          if (settled) return;
          settled = true;
          if (safetyTimer) window.clearTimeout(safetyTimer);
          window.__motkaNativeTtsDone = undefined;
          if (this.speakingSpeaker === speaker) this.speakingSpeaker = null;
          if (this.speechEndResolve === finish) this.speechEndResolve = null;
          resolve();
        };
        try {
          this.speakingSpeaker = speaker;
          this.speechFallbackStartedAt = performance.now();
          this.speechEndResolve = finish;
          window.__motkaNativeTtsDone = finish;
          const maxWait = Math.min(9500, Math.max(2200, text.length * 85));
          safetyTimer = window.setTimeout(finish, maxWait);
          const ok = androidBridge.speakText!(text, speaker, finalRate, finalPitch);
          if (ok === false) {
            finish();
          }
        } catch {
          finish();
        }
      });
    }

    // 2. Web Browser SpeechSynthesis fallback
    if (!('speechSynthesis' in window)) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.speakingSpeaker === speaker) this.speakingSpeaker = null;
        if (this.speechEndResolve === finish) this.speechEndResolve = null;
        resolve();
      };

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
        utterance.rate = finalRate;
        utterance.volume = Math.min(1, Math.max(0.3, volume));
        const voices = window.speechSynthesis.getVoices();
        const hiVoice =
          voices.find((v) => /hi[-_]IN/i.test(v.lang) && /natural|google|microsoft|neural/i.test(v.name)) ||
          voices.find((v) => /hi[-_]IN|Hindi/i.test(v.lang)) ||
          voices.find((v) => /en[-_]IN/i.test(v.lang));
        if (hiVoice) utterance.voice = hiVoice;
        utterance.pitch = finalPitch;

        this.speakingSpeaker = speaker;
        this.speechFallbackStartedAt = performance.now();
        this.speechEndResolve = finish;

        const maxWait = Math.min(9000, Math.max(2500, text.length * 85));
        const safetyTimer = window.setTimeout(finish, maxWait);

        utterance.onend = () => {
          window.clearTimeout(safetyTimer);
          finish();
        };
        utterance.onerror = () => {
          window.clearTimeout(safetyTimer);
          finish();
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    });
  }

  public getLipSync(): {
    speaker: CharacterId | null;
    level: number;
    openness: number;
    width: number;
  } {
    if (!this.speakingSpeaker || this.speakingSpeaker === 'npc' || !this.analyser || !this.analyserData) {
      return { speaker: null, level: 0, openness: 0, width: 1 };
    }
    this.analyser.getByteTimeDomainData(this.analyserData);
    let sumSq = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      const v = (this.analyserData[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this.analyserData.length);
    if (rms > 0.005 || this.currentSource) {
      // Extract spectral formant energy for accurate mouth openness (vowels) & width (consonants)
      this.analyser.getByteFrequencyData(this.analyserData);
      let lowMid = 0;
      let highBand = 0;
      const len = this.analyserData.length;
      for (let i = 1; i < Math.min(len, 18); i++) lowMid += this.analyserData[i];
      for (let i = 18; i < Math.min(len, 52); i++) highBand += this.analyserData[i];
      const vowelEnergy = lowMid / (17 * 255);
      const fricativeEnergy = highBand / (34 * 255);
      const level = Math.min(1, rms * 4.8);
      const openness = Math.min(1.25, Math.max(level * 0.65, vowelEnergy * 2.2));
      const width = 0.8 + Math.min(0.65, fricativeEnergy * 1.9);
      return {
        speaker: this.speakingSpeaker,
        level,
        openness,
        width,
      };
    }
    // Natural syllable envelope when browser speech fallback is active
    const t = (performance.now() - this.speechFallbackStartedAt) * 0.014;
    const synthetic = Math.max(0.1, 0.42 + 0.32 * Math.sin(t) * Math.cos(t * 0.63));
    return {
      speaker: this.speakingSpeaker,
      level: synthetic,
      openness: synthetic * 1.05,
      width: 0.92 + Math.abs(Math.cos(t * 1.4)) * 0.35,
    };
  }

  public updateEngineAudio(active: boolean, speedKmh: number, boosting = false) {
    if (!active || !this.sfxEnabled || !this.isUnlocked || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const now = this.ctx.currentTime;
    if (!this.engineOsc || !this.engineGain) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(52, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      gain.gain.setValueAtTime(0.0001, now);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      this.engineOsc = osc;
      this.engineGain = gain;
    }
    const ratio = Math.min(1.4, Math.abs(speedKmh) / 70);
    const boostAdd = boosting ? 28 : 0;
    this.engineOsc.frequency.setTargetAtTime(48 + ratio * 74 + boostAdd, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.024 + ratio * 0.036 + (boosting ? 0.025 : 0), now, 0.08);
  }

  public updateWeatherAmbience(isRaining: boolean, heavy: boolean) {
    if (
      !this.sfxEnabled ||
      !this.ambienceEnabled ||
      !this.isUnlocked ||
      !this.ctx ||
      !this.masterGain ||
      this.ctx.state !== 'running'
    ) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
      return;
    }
    const desiredMode: 'rain' | 'meadow' = isRaining ? 'rain' : 'meadow';
    if (!this.hdWeatherBuffers.has(desiredMode) && !this.hdWeatherLoading.has(desiredMode)) {
      this.hdWeatherLoading.add(desiredMode);
      const url =
        desiredMode === 'rain'
          ? '/hd-world-assets/audio/rain_thunder_ambience.wav'
          : '/hd-world-assets/audio/meadow_birds_ambience.wav';
      void this.loadWavBuffer(url).then((buf) => {
        this.hdWeatherLoading.delete(desiredMode);
        if (buf) this.hdWeatherBuffers.set(desiredMode, buf);
      });
    }

    const now = this.ctx.currentTime;
    const hdBuf = this.hdWeatherBuffers.get(desiredMode);
    if (hdBuf && (!this.rainSource || this.activeWeatherMode !== desiredMode)) {
      if (this.rainSource) {
        try {
          this.rainSource.stop();
        } catch {
          // ignore
        }
      }
      const src = this.ctx.createBufferSource();
      src.buffer = hdBuf;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      this.rainSource = src;
      this.rainGain = g;
      this.activeWeatherMode = desiredMode;
    } else if (!this.rainSource) {
      const dur = 2.0;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = isRaining ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(isRaining ? 950 : 360, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      this.rainSource = src;
      this.rainGain = g;
      this.activeWeatherMode = null;
    }

    if (this.rainGain) {
      const target = isRaining ? (heavy ? 0.095 : 0.055) : 0.028;
      this.rainGain.gain.setTargetAtTime(target, now, 0.35);
    }
  }

  public dispose() {
    this.stopSpeaking();
    this.stopMusic();
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
      } catch {
        // ignore
      }
      this.engineOsc = null;
      this.engineGain = null;
    }
    if (this.rainSource) {
      try {
        this.rainSource.stop();
      } catch {
        // ignore
      }
      this.rainSource = null;
      this.rainGain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
