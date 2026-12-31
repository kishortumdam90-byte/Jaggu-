import { ACTIVITY_META, CITY_NPCS, WORLD_LOCATIONS } from '../data/catalog';
import type {
  PlannedTask,
  TaskPlanSnapshot,
  VoiceCommanderAction,
  VoiceRoutine,
  VoiceSpeakerProfile,
  ZoneId,
} from '../types/world';
import {
  executeValidatedActions,
  validateCommanderAction,
  type GameActionExecutors,
} from './aiCommander';

function describeTask(action: VoiceCommanderAction): {
  label: string;
  targetCharacter: string;
  destination?: ZoneId;
  requiredResources: PlannedTask['requiredResources'];
  waitMs: number;
} {
  const targetCharacter = String(action.target || 'both');
  switch (action.actionType) {
    case 'vehicle_control': {
      const va = action.vehicleAction || 'toggle';
      const zName = action.zone
        ? WORLD_LOCATIONS.find((l) => l.id === action.zone)?.labelEn || action.zone
        : '';
      const label =
        va === 'bring'
          ? 'Bring Car'
          : va === 'park'
          ? 'Park Vehicle'
          : va === 'drive_to'
          ? `Drive to ${zName || 'Destination'}`
          : va === 'select'
          ? `Select ${action.vehicleVariant || 'Vehicle'}`
          : `Vehicle: ${va}`;
      return {
        label,
        targetCharacter,
        destination: action.zone,
        requiredResources: ['vehicle'],
        waitMs: va === 'drive_to' ? 3600 : va === 'bring' || va === 'park' ? 1800 : 800,
      };
    }
    case 'navigate_zone': {
      const zLabel =
        WORLD_LOCATIONS.find((l) => l.id === action.zone)?.labelEn || action.zone || 'Location';
      return {
        label: `Go to ${zLabel}`,
        targetCharacter,
        destination: action.zone,
        requiredResources: [],
        waitMs: 3200,
      };
    }
    case 'find_nearest':
      return {
        label: `Find nearest ${action.nearestQuery || 'place'}`,
        targetCharacter,
        requiredResources: [],
        waitMs: 3000,
      };
    case 'start_activity': {
      const aLabel = action.activity ? ACTIVITY_META[action.activity]?.labelEn || action.activity : 'Activity';
      return {
        label: `Activity: ${aLabel}`,
        targetCharacter,
        destination: action.zone,
        requiredResources: [],
        waitMs: 2600,
      };
    }
    case 'move_character':
    case 'group_command': {
      const mm = action.moveMode || 'come_here';
      const labelMap: Record<string, string> = {
        come_here: 'Come Here',
        follow_me: 'Follow Me',
        stop: 'Stop',
        return_home: 'Return Home',
        gather_house: 'Gather at House',
        go_zone: 'Move to Zone',
        jump: 'Jump',
        sit: 'Sit Down',
        stand: 'Stand Up',
        wave: 'Wave Hello',
        walk: 'Walk Slowly',
        run: 'Run Fast',
        call_companion: 'Call Companion',
        introduce: 'Introduce Self',
        daily_routine: 'Daily Routine',
        divide_teams: 'Divide Teams',
        lie_down: 'Lie Down',
        flip: '360 Flip',
        hold_hands: 'Hold Hands',
        slap: 'Playful Slap',
        propose: 'Propose',
        pair_chat: 'Group Banter',
      };
      return {
        label: `${targetCharacter}: ${labelMap[mm] || mm}`,
        targetCharacter,
        destination: action.zone,
        requiredResources: mm === 'call_companion' ? ['companion'] : [],
        waitMs: mm === 'return_home' || mm === 'gather_house' || mm === 'go_zone' ? 2800 : 1200,
      };
    }
    case 'city_event':
      return {
        label: `City Event (${(action.cityEventKind || 'fair_festival').replace('_', ' ')})`,
        targetCharacter: 'all',
        requiredResources: ['world_admin'],
        waitMs: 1800,
      };
    case 'home_control':
      return {
        label: `Home: ${(action.homeAction || 'decorate_villa').replace('_', ' ')}`,
        targetCharacter: 'system',
        requiredResources: ['world_admin'],
        waitMs: 1200,
      };
    case 'npc_interact': {
      const npc = CITY_NPCS.find((n) => n.id === action.npcId);
      return {
        label: `Talk to ${npc?.name || 'Citizen'}`,
        targetCharacter: npc?.id || 'npc',
        requiredResources: ['npc'],
        waitMs: 1200,
      };
    }
    case 'take_screenshot':
      return {
        label: 'Take Photo',
        targetCharacter: 'system',
        requiredResources: [],
        waitMs: 900,
      };
    default:
      return {
        label: action.actionType.replace('_', ' '),
        targetCharacter,
        requiredResources:
          action.actionType === 'update_setting' ? ['world_admin'] : [],
        waitMs: 650,
      };
  }
}

/**
 * Autonomous AI Task Planner 5.0:
 * Breaks multi-step spoken instructions into prioritized PlannedTasks with
 * resource validation, sequential arrival-aware execution, interruption, pause,
 * cancel, and resume of previous plans.
 */
export class TaskPlanner {
  private snapshot: TaskPlanSnapshot = {
    planId: '',
    title: '',
    status: 'idle',
    currentIndex: 0,
    tasks: [],
    hasPausedPrevious: false,
  };
  private pausedSnapshot: TaskPlanSnapshot | null = null;
  private runToken = 0;
  private onUpdate?: (snap: TaskPlanSnapshot) => void;

  constructor(onUpdate?: (snap: TaskPlanSnapshot) => void) {
    this.onUpdate = onUpdate;
  }

  public getSnapshot(): TaskPlanSnapshot {
    return {
      ...this.snapshot,
      tasks: this.snapshot.tasks.map((t) => ({ ...t })),
    };
  }

  private emit() {
    this.onUpdate?.(this.getSnapshot());
  }

  public cancelCurrentPlan(): boolean {
    if (this.snapshot.status === 'idle' || this.snapshot.status === 'completed') {
      return false;
    }
    this.runToken++;
    this.snapshot.status = 'cancelled';
    this.snapshot.tasks = this.snapshot.tasks.map((t) =>
      t.executionState === 'queued' || t.executionState === 'in_progress'
        ? { ...t, executionState: 'cancelled', completionStatus: 'Cancelled by player' }
        : t,
    );
    this.emit();
    return true;
  }

  public pauseCurrentPlan(): boolean {
    if (this.snapshot.status !== 'running') return false;
    this.runToken++;
    this.snapshot.status = 'paused';
    this.snapshot.tasks = this.snapshot.tasks.map((t) =>
      t.executionState === 'in_progress'
        ? { ...t, executionState: 'paused', completionStatus: 'Paused by player' }
        : t,
    );
    this.pausedSnapshot = this.getSnapshot();
    this.snapshot.hasPausedPrevious = true;
    this.emit();
    return true;
  }

  public hasPausedPlan(): boolean {
    return Boolean(this.pausedSnapshot && this.pausedSnapshot.tasks.some((t) => t.executionState === 'paused' || t.executionState === 'queued'));
  }

  public async resumePreviousPlan(
    profile: VoiceSpeakerProfile | undefined,
    routines: VoiceRoutine[],
    exec: GameActionExecutors,
  ): Promise<{ executedLabels: string[]; blockedReasons: string[]; resumed: boolean }> {
    const targetSnap =
      this.snapshot.status === 'paused' ? this.getSnapshot() : this.pausedSnapshot;
    if (!targetSnap) {
      return { executedLabels: [], blockedReasons: [], resumed: false };
    }
    this.pausedSnapshot = null;
    this.snapshot = {
      ...targetSnap,
      status: 'running',
      hasPausedPrevious: false,
      tasks: targetSnap.tasks.map((t) =>
        t.executionState === 'paused'
          ? { ...t, executionState: 'queued', completionStatus: 'Resuming...' }
          : t,
      ),
    };
    this.emit();
    const res = await this.executePlanLoop(profile, routines, exec);
    return { ...res, resumed: true };
  }

  public async enqueueAndRun(params: {
    title: string;
    actions: VoiceCommanderAction[];
    profile: VoiceSpeakerProfile | undefined;
    routines: VoiceRoutine[];
    exec: GameActionExecutors;
  }): Promise<{ executedLabels: string[]; blockedReasons: string[]; failedCount: number }> {
    const { actions, profile, routines, exec } = params;
    const executable = actions.filter(
      (a) => a.actionType !== 'chat_only' && a.actionType !== 'plan_control',
    );
    if (executable.length === 0) {
      return { executedLabels: [], blockedReasons: [], failedCount: 0 };
    }

    const hasUrgent = executable.some(
      (a) =>
        a.planPriority === 'urgent' ||
        (a.actionType === 'move_character' && a.moveMode === 'stop') ||
        (a.actionType === 'group_command' && a.moveMode === 'stop'),
    );

    // If an earlier multi-step plan is actively running and a new interruption arrives,
    // save the earlier plan as paused so the player can say "resume previous task" later!
    if (this.snapshot.status === 'running' && this.snapshot.tasks.length > 1) {
      this.runToken++;
      const saved = this.getSnapshot();
      saved.status = 'paused';
      saved.tasks = saved.tasks.map((t) =>
        t.executionState === 'in_progress'
          ? { ...t, executionState: 'paused', completionStatus: 'Paused for urgent instruction' }
          : t,
      );
      this.pausedSnapshot = saved;
    }

    const planId = `plan_${Date.now()}`;
    const tasks: PlannedTask[] = executable.map((action, idx) => {
      const desc = describeTask(action);
      return {
        taskId: `${planId}_t${idx + 1}`,
        label: desc.label,
        targetCharacter: desc.targetCharacter,
        destination: desc.destination,
        action,
        priority: hasUrgent || action.planPriority === 'urgent' ? 'urgent' : 'normal',
        requiredResources: desc.requiredResources,
        executionState: 'queued',
        completionStatus: 'Pending',
        waitMs: executable.length === 1 ? 0 : desc.waitMs,
      };
    });

    this.snapshot = {
      planId,
      title: params.title,
      status: 'running',
      currentIndex: 0,
      tasks,
      hasPausedPrevious: this.hasPausedPlan(),
    };
    this.emit();

    return this.executePlanLoop(profile, routines, exec);
  }

  private async executePlanLoop(
    profile: VoiceSpeakerProfile | undefined,
    routines: VoiceRoutine[],
    exec: GameActionExecutors,
  ): Promise<{ executedLabels: string[]; blockedReasons: string[]; failedCount: number }> {
    const token = ++this.runToken;
    const executedLabels: string[] = [];
    const blockedReasons: string[] = [];
    let failedCount = 0;

    for (let i = 0; i < this.snapshot.tasks.length; i++) {
      if (token !== this.runToken) break;
      const task = this.snapshot.tasks[i];
      if (task.executionState === 'completed' || task.executionState === 'cancelled') {
        continue;
      }

      this.snapshot.currentIndex = i;
      const check = validateCommanderAction(task.action, profile);
      if (!check.allowed || !check.sanitized) {
        task.executionState = 'failed';
        task.completionStatus = check.reason || 'Permission denied';
        failedCount++;
        if (check.reason) blockedReasons.push(check.reason);
        this.emit();
        continue;
      }

      task.executionState = 'in_progress';
      task.completionStatus = 'Executing...';
      this.emit();

      const res = executeValidatedActions([check.sanitized], profile, routines, exec);
      if (res.blockedReasons.length > 0) {
        task.executionState = 'failed';
        task.completionStatus = res.blockedReasons.join(', ');
        failedCount++;
        blockedReasons.push(...res.blockedReasons);
        this.emit();
        continue;
      }

      executedLabels.push(...res.executedLabels);

      // For multi-step plans, wait cleanly for character/vehicle arrival or step beat
      if (task.waitMs > 0 && i < this.snapshot.tasks.length - 1) {
        const startAt = Date.now();
        while (Date.now() - startAt < task.waitMs) {
          if (token !== this.runToken) break;
          if (task.destination && exec.getDistanceToZone) {
            const dist = exec.getDistanceToZone(task.destination);
            if (dist !== null && dist < 3.6 && Date.now() - startAt >= 900) {
              break;
            }
          }
          await new Promise((r) => window.setTimeout(r, 180));
        }
      }

      if (token !== this.runToken) break;
      task.executionState = 'completed';
      task.completionStatus = res.executedLabels[0] || 'Completed';
      this.emit();
    }

    if (token === this.runToken) {
      this.snapshot.status =
        failedCount > 0 && executedLabels.length === 0 ? 'failed' : 'completed';
      this.emit();
      // Auto-clear completed single-step plans quickly; keep multi-step summary briefly visible
      const clearAfter = this.snapshot.tasks.length > 1 ? 4200 : 1200;
      const donePlanId = this.snapshot.planId;
      window.setTimeout(() => {
        if (this.snapshot.planId === donePlanId && this.snapshot.status !== 'running') {
          this.snapshot = {
            planId: '',
            title: '',
            status: 'idle',
            currentIndex: 0,
            tasks: [],
            hasPausedPrevious: this.hasPausedPlan(),
          };
          this.emit();
        }
      }, clearAfter);
    }

    return { executedLabels, blockedReasons, failedCount };
  }
}
