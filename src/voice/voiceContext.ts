import type {
  ActivityId,
  CustomVoiceCommand,
  PendingVoiceClarification,
  VoiceCommanderAction,
  VoiceCommanderResponse,
  VoiceContextMemory,
  VoiceShortcutSuggestion,
  ZoneId,
} from '../types/world';

const rx = (pattern: string) =>
  new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}_])(?:${pattern})(?=$|[^\\p{L}\\p{M}\\p{N}_])`, 'iu');

export class ContextualMemoryManager {
  private memory: VoiceContextMemory = {
    lastMentionedCharacter: null,
    lastDestination: null,
    lastActivity: null,
    lastNpcId: null,
    pendingClarification: null,
  };

  public getSnapshot(): VoiceContextMemory {
    return { ...this.memory };
  }

  public setPendingClarification(pending: PendingVoiceClarification | null) {
    this.memory.pendingClarification = pending;
  }

  public clear() {
    this.memory = {
      lastMentionedCharacter: null,
      lastDestination: null,
      lastActivity: null,
      lastNpcId: null,
      pendingClarification: null,
    };
  }

  public updateFromTurn(transcript: string, response: VoiceCommanderResponse) {
    const lower = transcript.toLowerCase();
    const mentionsMotka = rx('motka|मोटका').test(lower);
    const mentionsMotki = rx('motki|मोटकी').test(lower);
    const mentionsChoco = rx('choco|चोको|chhotu|छोटू').test(lower);
    const mentionsJaggu = rx('jaggu|जग्गू').test(lower);

    if (mentionsChoco && mentionsJaggu && !mentionsMotka && !mentionsMotki) {
      this.memory.lastMentionedCharacter = 'choco_jaggu';
    } else if (mentionsChoco && !mentionsMotka && !mentionsMotki && !mentionsJaggu) {
      this.memory.lastMentionedCharacter = 'choco';
    } else if (mentionsJaggu && !mentionsMotka && !mentionsMotki && !mentionsChoco) {
      this.memory.lastMentionedCharacter = 'jaggu';
    } else if (mentionsMotka && !mentionsMotki && !mentionsChoco && !mentionsJaggu) {
      this.memory.lastMentionedCharacter = 'motka';
    } else if (mentionsMotki && !mentionsMotka && !mentionsChoco && !mentionsJaggu) {
      this.memory.lastMentionedCharacter = 'motki';
    } else if (rx('both|dono|दोनों').test(lower)) {
      this.memory.lastMentionedCharacter = 'both';
    } else if (rx('sab|everyone|all|सब|सभी|चाऱों|charo').test(lower)) {
      this.memory.lastMentionedCharacter = 'all';
    }

    for (const a of response.actions || []) {
      if (
        a.target === 'motka' ||
        a.target === 'motki' ||
        a.target === 'choco' ||
        a.target === 'jaggu' ||
        a.target === 'both' ||
        a.target === 'choco_jaggu' ||
        a.target === 'all'
      ) {
        this.memory.lastMentionedCharacter = a.target;
      }
      if (a.zone) this.memory.lastDestination = a.zone;
      if (a.activity) this.memory.lastActivity = a.activity;
      if (a.npcId) this.memory.lastNpcId = a.npcId;
    }

    if (response.pendingClarification) {
      this.memory.pendingClarification = response.pendingClarification;
    } else if (
      response.actions.some(
        (a) => a.actionType !== 'chat_only' && a.actionType !== 'plan_control',
      )
    ) {
      // Pending question was answered and converted into real gameplay actions
      this.memory.pendingClarification = null;
    }
  }
}

const LEARNING_STORAGE_KEY = 'motka_motki_voice_phrase_counts_v1';

interface PhraseStat {
  phrase: string;
  count: number;
  lastActionType: CustomVoiceCommand['actionType'];
  lastParam: string;
  lastLabel: string;
}

/**
 * Smart Voice Learning Tracker:
 * Observes repeated spoken commands and proposes optional user-approved shortcuts.
 * Never silently alters existing command mappings without explicit user approval.
 */
export class VoiceLearningTracker {
  private stats: Record<string, PhraseStat> = {};
  private dismissed = new Set<string>();

  constructor() {
    this.load();
  }

  private load() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(LEARNING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          stats?: Record<string, PhraseStat>;
          dismissed?: string[];
        };
        if (parsed.stats) this.stats = parsed.stats;
        if (Array.isArray(parsed.dismissed)) {
          this.dismissed = new Set(parsed.dismissed);
        }
      }
    } catch {
      // Ignore storage read failures
    }
  }

  private save() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        LEARNING_STORAGE_KEY,
        JSON.stringify({
          stats: this.stats,
          dismissed: Array.from(this.dismissed).slice(-40),
        }),
      );
    } catch {
      // Ignore quota failures
    }
  }

  public recordCommand(transcript: string, actions: VoiceCommanderAction[]) {
    const clean = transcript.trim().toLowerCase().replace(/[।.!?]+$/g, '');
    if (clean.length < 4 || clean.length > 48) return;
    const primary = actions.find(
      (a) =>
        a.actionType === 'navigate_zone' ||
        a.actionType === 'start_activity' ||
        a.actionType === 'camera_control' ||
        a.actionType === 'take_screenshot' ||
        a.actionType === 'open_ui',
    );
    if (!primary) return;

    let actionType: CustomVoiceCommand['actionType'] = 'navigate_zone';
    let param = 'park';
    let label = clean;

    if (primary.actionType === 'navigate_zone' && primary.zone) {
      actionType = 'navigate_zone';
      param = primary.zone;
      label = `Go to ${primary.zone}`;
    } else if (primary.actionType === 'start_activity' && primary.activity) {
      actionType = 'start_activity';
      param = primary.activity;
      label = `Start ${primary.activity}`;
    } else if (primary.actionType === 'camera_control' && primary.cameraPreset) {
      actionType = 'camera_control';
      param = primary.cameraPreset;
      label = `Camera ${primary.cameraPreset}`;
    } else if (primary.actionType === 'take_screenshot') {
      actionType = 'take_screenshot';
      param = 'photo';
      label = 'Take Screenshot';
    } else if (primary.actionType === 'open_ui' && primary.uiDrawer) {
      actionType = 'open_ui';
      param = primary.uiDrawer;
      label = `Open ${primary.uiDrawer}`;
    } else {
      return;
    }

    const prev = this.stats[clean];
    this.stats[clean] = {
      phrase: clean,
      count: (prev?.count || 0) + 1,
      lastActionType: actionType,
      lastParam: param,
      lastLabel: label,
    };
    this.save();
  }

  public getSuggestions(existing: CustomVoiceCommand[]): VoiceShortcutSuggestion[] {
    const existingSet = new Set(existing.map((c) => c.phrase.trim().toLowerCase()));
    return Object.values(this.stats)
      .filter((s) => s.count >= 2 && !existingSet.has(s.phrase) && !this.dismissed.has(s.phrase))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map((s) => ({
        phrase: s.phrase,
        count: s.count,
        actionType: s.lastActionType,
        param: s.lastParam,
        label: s.lastLabel,
      }));
  }

  public dismissSuggestion(phrase: string) {
    this.dismissed.add(phrase.trim().toLowerCase());
    this.save();
  }

  public clearAll() {
    this.stats = {};
    this.dismissed.clear();
    this.save();
  }
}

export function resolveContextZoneActivity(
  preferredZone: ZoneId | undefined,
  preferredActivity: ActivityId | undefined,
  ctx: VoiceContextMemory,
): { zone?: ZoneId; activity?: ActivityId } {
  return {
    zone: preferredZone || ctx.lastDestination || undefined,
    activity: preferredActivity || ctx.lastActivity || undefined,
  };
}
