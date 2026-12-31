import type {
  ActivityId,
  AvatarCustomization,
  MultiplayerChatMessage,
  MultiplayerMember,
  MultiplayerRole,
  MultiplayerRoomState,
  TimeOfDay,
  WeatherType,
  ZoneId,
} from '../types/world';

export type MultiplayerStatus = 'disconnected' | 'connecting' | 'connected';

export interface RtcSignalInbound {
  fromClientId: string;
  signalType: 'offer' | 'answer' | 'ice';
  payload: unknown;
}

export interface DmRelayInbound {
  fromUid?: string;
  fromName: string;
  fromTag?: string;
  text: string;
  timestamp: number;
}

export interface MultiplayerEvents {
  onStatus?: (status: MultiplayerStatus) => void;
  onWelcome?: (clientId: string) => void;
  onRoomState?: (room: MultiplayerRoomState) => void;
  onLeftRoom?: () => void;
  onRtcSignal?: (signal: RtcSignalInbound) => void;
  onDmRelay?: (dm: DmRelayInbound) => void;
  onError?: (message: string) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private events: MultiplayerEvents;
  private clientId: string | null = null;
  private status: MultiplayerStatus = 'disconnected';
  private pendingMessages: string[] = [];
  private latestRoom: MultiplayerRoomState | null = null;

  constructor(events: MultiplayerEvents) {
    this.events = events;
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public getStatus(): MultiplayerStatus {
    return this.status;
  }

  private setStatus(next: MultiplayerStatus) {
    this.status = next;
    this.events.onStatus?.(next);
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/multiplayer`;
    this.setStatus('connecting');
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.setStatus('connected');
      while (this.pendingMessages.length > 0 && ws.readyState === WebSocket.OPEN) {
        const msg = this.pendingMessages.shift();
        if (msg) ws.send(msg);
      }
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as {
          type: string;
          clientId?: string;
          room?: MultiplayerRoomState;
          member?: MultiplayerMember;
          message?: string | MultiplayerChatMessage;
          fromClientId?: string;
          signalType?: 'offer' | 'answer' | 'ice';
          payload?: unknown;
          fromUid?: string;
          fromName?: string;
          fromTag?: string;
          text?: string;
          timestamp?: number;
        };
        if (msg.type === 'welcome' && msg.clientId) {
          this.clientId = msg.clientId;
          this.events.onWelcome?.(msg.clientId);
        } else if (msg.type === 'room:joined' && msg.room) {
          if (msg.clientId) {
            this.clientId = msg.clientId;
            this.events.onWelcome?.(msg.clientId);
          }
          this.latestRoom = msg.room;
          this.events.onRoomState?.(msg.room);
        } else if (msg.type === 'room:state' && msg.room) {
          this.latestRoom = msg.room;
          this.events.onRoomState?.(msg.room);
        } else if (msg.type === 'player:moved' && msg.member && this.latestRoom) {
          const moved = msg.member;
          const idx = this.latestRoom.members.findIndex((m) => m.clientId === moved.clientId);
          const members =
            idx >= 0
              ? this.latestRoom.members.map((m, i) => (i === idx ? moved : m))
              : [...this.latestRoom.members, moved];
          this.latestRoom = { ...this.latestRoom, members };
          this.events.onRoomState?.(this.latestRoom);
        } else if (msg.type === 'room:chat_msg' && msg.message && typeof msg.message === 'object' && this.latestRoom) {
          const chat = [...this.latestRoom.chat, msg.message].slice(-40);
          this.latestRoom = { ...this.latestRoom, chat };
          this.events.onRoomState?.(this.latestRoom);
        } else if (msg.type === 'rtc:signal' && msg.fromClientId && msg.signalType) {
          this.events.onRtcSignal?.({
            fromClientId: msg.fromClientId,
            signalType: msg.signalType,
            payload: msg.payload,
          });
        } else if (msg.type === 'dm:relay' && msg.text) {
          this.events.onDmRelay?.({
            fromUid: msg.fromUid,
            fromName: msg.fromName || 'Friend',
            fromTag: msg.fromTag,
            text: msg.text,
            timestamp: msg.timestamp || Date.now(),
          });
        } else if (msg.type === 'room:left') {
          this.latestRoom = null;
          this.events.onLeftRoom?.();
        } else if ((msg.type === 'room:error' || msg.type === 'error') && typeof msg.message === 'string') {
          this.events.onError?.(msg.message);
        }
      } catch {
        // Ignore malformed server payload
      }
    };

    ws.onerror = () => {
      this.events.onError?.('Could not reach live multiplayer server.');
    };

    ws.onclose = () => {
      this.ws = null;
      this.clientId = null;
      this.latestRoom = null;
      this.setStatus('disconnected');
    };
  }

  private send(payload: Record<string, unknown>): void {
    const raw = JSON.stringify(payload);
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED || this.ws.readyState === WebSocket.CLOSING) {
      this.pendingMessages.push(raw);
      this.connect();
      return;
    }
    if (this.ws.readyState === WebSocket.CONNECTING) {
      this.pendingMessages.push(raw);
      return;
    }
    this.ws.send(raw);
  }

  public createRoom(opts: {
    name: string;
    uid?: string;
    playerTag?: string;
    avatar?: AvatarCustomization;
    role: MultiplayerRole;
    isPrivate: boolean;
    activeZone: ZoneId;
    activeActivity: ActivityId;
    weather: WeatherType;
    timeOfDay: TimeOfDay;
  }): void {
    this.send({ type: 'room:create', ...opts });
  }

  public joinRoom(opts: {
    roomCode: string;
    name: string;
    uid?: string;
    playerTag?: string;
    avatar?: AvatarCustomization;
    role: MultiplayerRole;
  }): void {
    this.send({
      type: 'room:join',
      ...opts,
      roomCode: opts.roomCode.trim().toUpperCase(),
    });
  }

  public leaveRoom(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
  }

  public sendPlayerState(pose: {
    x: number;
    z: number;
    yaw: number;
    activity: ActivityId;
    isDriving: boolean;
    name?: string;
    playerTag?: string;
    avatar?: AvatarCustomization;
    isSpeaking?: boolean;
    isMuted?: boolean;
  }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'player:state', ...pose }));
  }

  public sendRtcSignal(
    toClientId: string,
    signalType: 'offer' | 'answer' | 'ice',
    payload: unknown,
  ): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'rtc:signal', toClientId, signalType, payload }));
  }

  public sendVoiceState(isSpeaking: boolean, isMuted: boolean): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'rtc:voice_state', isSpeaking, isMuted }));
  }

  public sendDmRelay(toUid: string, text: string): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !text.trim()) return;
    this.ws.send(JSON.stringify({ type: 'dm:relay', toUid, text: text.trim().slice(0, 400) }));
  }

  public sendChat(text: string): void {
    if (!text.trim()) return;
    this.send({ type: 'room:chat', text: text.trim().slice(0, 220) });
  }

  public sendWorldAction(patch: {
    activeZone?: ZoneId;
    activeActivity?: ActivityId;
    weather?: WeatherType;
    timeOfDay?: TimeOfDay;
  }): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: 'room:world_action',
        ...(patch.activeZone ? { zone: patch.activeZone } : {}),
        ...(patch.activeActivity ? { activity: patch.activeActivity } : {}),
        ...(patch.weather ? { weather: patch.weather } : {}),
        ...(patch.timeOfDay ? { timeOfDay: patch.timeOfDay } : {}),
      }),
    );
  }

  public dispose(): void {
    this.pendingMessages = [];
    this.latestRoom = null;
    this.ws?.close();
    this.ws = null;
  }
}
