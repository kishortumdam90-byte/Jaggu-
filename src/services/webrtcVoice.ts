export interface WebRtcSignalMessage {
  fromClientId: string;
  signalType: 'offer' | 'answer' | 'ice';
  payload: unknown;
}

export type SendSignalFn = (
  toClientId: string,
  signalType: 'offer' | 'answer' | 'ice',
  payload: unknown,
) => void;

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

interface PeerSession {
  pc: RTCPeerConnection;
  audioEl: HTMLAudioElement;
  analyser?: AnalyserNode;
  source?: MediaStreamAudioSourceNode;
  isSpeaking: boolean;
}

/**
 * WebRTC P2P Live Voice Mesh for Multiplayer Rooms.
 * Uses the existing WebSocket room server as signaling relay.
 */
export class WebRtcVoiceManager {
  private localStream: MediaStream | null = null;
  private peers = new Map<string, PeerSession>();
  private sendSignal: SendSignalFn | null = null;
  private localClientId: string | null = null;
  private remoteIds: string[] = [];
  private isMuted = false;
  private audioCtx: AudioContext | null = null;
  private localAnalyser: AnalyserNode | null = null;
  private vadTimer: number | null = null;
  private lastLocalSpeaking = false;
  private onSpeakingChange?: (localSpeaking: boolean, speakingPeers: string[]) => void;

  constructor(opts?: {
    onSpeakingChange?: (localSpeaking: boolean, speakingPeers: string[]) => void;
  }) {
    this.onSpeakingChange = opts?.onSpeakingChange;
  }

  public isActive(): boolean {
    return Boolean(this.localStream);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public async startMic(sendSignal: SendSignalFn): Promise<void> {
    this.sendSignal = sendSignal;
    if (this.localStream) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Live microphone capture is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });
    this.localStream = stream;
    this.isMuted = false;

    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AC();
      const src = this.audioCtx.createMediaStreamSource(stream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      this.localAnalyser = analyser;
    } catch {
      // Optional local VAD meter
    }

    // Add tracks to any existing peer connections
    for (const [, session] of this.peers) {
      for (const track of stream.getTracks()) {
        session.pc.addTrack(track, stream);
      }
    }

    this.startVadLoop();
    if (this.localClientId) {
      await this.syncPeers(this.remoteIds, this.localClientId, sendSignal);
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.localStream) {
      for (const track of this.localStream.getAudioTracks()) {
        track.enabled = !muted;
      }
    }
    if (muted && this.lastLocalSpeaking) {
      this.lastLocalSpeaking = false;
      this.emitSpeaking();
    }
  }

  public async syncPeers(
    remoteClientIds: string[],
    localClientId: string,
    sendSignal: SendSignalFn,
  ): Promise<void> {
    this.remoteIds = remoteClientIds.filter((id) => id && id !== localClientId);
    this.localClientId = localClientId;
    this.sendSignal = sendSignal;

    // Remove peers who left
    const activeSet = new Set(this.remoteIds);
    for (const [peerId, session] of this.peers.entries()) {
      if (!activeSet.has(peerId)) {
        this.closePeer(peerId, session);
      }
    }

    if (!this.localStream) return;

    // Create connections with deterministic initiator (lexicographically smaller clientId initiates offer)
    for (const peerId of this.remoteIds) {
      if (this.peers.has(peerId)) continue;
      const shouldOffer = localClientId < peerId;
      const session = this.createPeer(peerId);
      if (shouldOffer) {
        try {
          const offer = await session.pc.createOffer();
          await session.pc.setLocalDescription(offer);
          this.sendSignal?.(peerId, 'offer', offer);
        } catch {
          // Ignore transient offer race
        }
      }
    }
  }

  public async handleSignal(msg: WebRtcSignalMessage): Promise<void> {
    const peerId = msg.fromClientId;
    if (!peerId || !this.localStream) return;
    let session = this.peers.get(peerId);
    if (!session) {
      session = this.createPeer(peerId);
    }

    try {
      if (msg.signalType === 'offer' && msg.payload) {
        await session.pc.setRemoteDescription(
          new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit),
        );
        const answer = await session.pc.createAnswer();
        await session.pc.setLocalDescription(answer);
        this.sendSignal?.(peerId, 'answer', answer);
      } else if (msg.signalType === 'answer' && msg.payload) {
        if (session.pc.signalingState !== 'stable') {
          await session.pc.setRemoteDescription(
            new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit),
          );
        }
      } else if (msg.signalType === 'ice' && msg.payload) {
        await session.pc.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit));
      }
    } catch {
      // Ignore out-of-order signaling frame
    }
  }

  private createPeer(peerId: string): PeerSession {
    const pc = new RTCPeerConnection(RTC_CONFIG);
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.setAttribute('playsinline', 'true');

    const session: PeerSession = { pc, audioEl, isSpeaking: false };
    this.peers.set(peerId, session);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendSignal?.(peerId, 'ice', ev.candidate.toJSON());
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams[0];
      if (!stream) return;
      audioEl.srcObject = stream;
      void audioEl.play().catch(() => {});

      if (this.audioCtx) {
        try {
          const src = this.audioCtx.createMediaStreamSource(stream);
          const analyser = this.audioCtx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          session.source = src;
          session.analyser = analyser;
        } catch {
          // Ignore remote analyser creation error
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        const current = this.peers.get(peerId);
        if (current) this.closePeer(peerId, current);
      }
    };

    return session;
  }

  private startVadLoop(): void {
    if (this.vadTimer !== null) window.clearInterval(this.vadTimer);
    const buf = new Uint8Array(128);
    this.vadTimer = window.setInterval(() => {
      let changed = false;

      let localNow = false;
      if (this.localAnalyser && !this.isMuted) {
        this.localAnalyser.getByteTimeDomainData(buf);
        let peak = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = Math.abs(buf[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        localNow = peak > 0.045;
      }
      if (localNow !== this.lastLocalSpeaking) {
        this.lastLocalSpeaking = localNow;
        changed = true;
      }

      for (const session of this.peers.values()) {
        if (!session.analyser) continue;
        session.analyser.getByteTimeDomainData(buf);
        let peak = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = Math.abs(buf[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        const spk = peak > 0.04;
        if (spk !== session.isSpeaking) {
          session.isSpeaking = spk;
          changed = true;
        }
      }

      if (changed) this.emitSpeaking();
    }, 160);
  }

  private emitSpeaking(): void {
    const speakingPeers: string[] = [];
    for (const [id, session] of this.peers.entries()) {
      if (session.isSpeaking) speakingPeers.push(id);
    }
    this.onSpeakingChange?.(this.lastLocalSpeaking, speakingPeers);
  }

  private closePeer(peerId: string, session: PeerSession): void {
    try {
      session.source?.disconnect();
    } catch {
      // ignore
    }
    try {
      session.pc.close();
    } catch {
      // ignore
    }
    session.audioEl.srcObject = null;
    this.peers.delete(peerId);
  }

  public stopMic(): void {
    if (this.vadTimer !== null) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    for (const [peerId, session] of Array.from(this.peers.entries())) {
      this.closePeer(peerId, session);
    }
    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        track.stop();
      }
      this.localStream = null;
    }
    this.localAnalyser = null;
    this.lastLocalSpeaking = false;
    this.isMuted = false;
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.onSpeakingChange?.(false, []);
  }

  public dispose(): void {
    this.stopMic();
  }
}
