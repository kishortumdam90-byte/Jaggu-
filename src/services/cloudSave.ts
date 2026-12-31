import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { MultiplayerRole, PersistedWorldState, PlayerProfile, ZoneId } from '../types/world';

export interface CloudRoomInvite {
  inviteId: string;
  roomCode: string;
  hostUid: string;
  hostName: string;
  targetRole: MultiplayerRole;
  activeZone: ZoneId;
  status: 'active' | 'closed';
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen) || fallback.slice(0, maxLen);
}

function sanitizeSlug(val: unknown, maxLen: number, fallback: string): string {
  const s = typeof val === 'string' ? val.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  return (s || fallback).slice(0, maxLen);
}

export async function syncUserProfile(
  user: User,
  favoriteRole: MultiplayerRole = 'observer',
  cloudSyncEnabled = true,
  playerProfile?: PlayerProfile,
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeSlug(user.uid, 128, user.uid);
  const publicPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const displayName = clampString(playerProfile?.displayName || user.displayName || 'Player', 64, 'Player');
  const photoUrl = clampString(user.photoURL || '', 512, '');
  const email = clampString(user.email || '', 160, 'player@motkamotki.app');

  try {
    const pubRef = doc(db, 'users', uid);
    const existing = await getDoc(pubRef);
    if (!existing.exists()) {
      await setDoc(pubRef, {
        uid,
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        favoriteRole,
        ...(playerProfile?.playerTag ? { playerTag: playerProfile.playerTag } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(pubRef, {
        displayName,
        ...(photoUrl ? { photoUrl } : {}),
        favoriteRole,
        ...(playerProfile?.playerTag ? { playerTag: playerProfile.playerTag } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  try {
    const privRef = doc(db, 'users', uid, 'private', 'info');
    const existingPriv = await getDoc(privRef);
    if (!existingPriv.exists()) {
      await setDoc(privRef, {
        uid,
        email,
        cloudSyncEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privRef, {
        email,
        cloudSyncEnabled,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function saveWorldToCloud(
  user: User,
  state: PersistedWorldState,
): Promise<boolean> {
  if (!user.emailVerified || !state.memoryPrivacy.cloudSyncEnabled) return false;
  const uid = sanitizeSlug(user.uid, 128, user.uid);
  const docPath = `worldSaves/${uid}`;

  const includeMemories = state.memoryPrivacy.recordMemories;
  const payloadBase = {
    version: Math.min(20, Math.max(1, Math.round(state.version || 4))),
    bondScore: Math.min(100, Math.max(0, Math.round(state.bondScore))),
    playerPoints: Math.min(10000000, Math.max(0, Math.round(state.playerPoints || 0))),
    photosTaken: Math.min(100000, Math.max(0, Math.round(state.photosTaken || 0))),
    moodMotka: clampString(state.moodMotka, 32, 'Happy'),
    moodMotki: clampString(state.moodMotki, 32, 'Playful'),
    activeZone: sanitizeSlug(state.activeZone, 48, 'meadow'),
    activeActivity: sanitizeSlug(state.activeActivity, 48, 'walk_together'),
    homeCustom: state.homeCustom,
    evolutionMotka: state.evolutionMotka,
    evolutionMotki: state.evolutionMotki,
    memoryPrivacy: state.memoryPrivacy,
    memoriesMotka: includeMemories ? state.memoriesMotka.slice(-40) : [],
    memoriesMotki: includeMemories ? state.memoriesMotki.slice(-40) : [],
    sharedMemories: includeMemories ? state.sharedMemories.slice(-30) : [],
    npcMemoryNotes: state.npcMemoryNotes || {},
    missions: state.missions.slice(0, 25),
    achievements: state.achievements.slice(0, 25),
    visitedZones: state.visitedZones.slice(0, 45),
    ...(state.playerProfile ? { playerProfile: state.playerProfile } : {}),
    ...(state.aiBrains ? { aiBrains: state.aiBrains } : {}),
    ...(typeof state.worldDayCount === 'number' ? { worldDayCount: Math.max(1, Math.round(state.worldDayCount)) } : {}),
    ...(Array.isArray(state.awayTimeline) ? { awayTimeline: state.awayTimeline.slice(0, 12) } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'worldSaves', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, payloadBase);
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function loadWorldFromCloud(
  user: User,
): Promise<Partial<PersistedWorldState> | null> {
  const uid = sanitizeSlug(user.uid, 128, user.uid);
  const docPath = `worldSaves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'worldSaves', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      bondScore: typeof data.bondScore === 'number' ? data.bondScore : undefined,
      playerPoints: typeof data.playerPoints === 'number' ? data.playerPoints : undefined,
      photosTaken: typeof data.photosTaken === 'number' ? data.photosTaken : undefined,
      moodMotka: typeof data.moodMotka === 'string' ? (data.moodMotka as PersistedWorldState['moodMotka']) : undefined,
      moodMotki: typeof data.moodMotki === 'string' ? (data.moodMotki as PersistedWorldState['moodMotki']) : undefined,
      activeZone: typeof data.activeZone === 'string' ? (data.activeZone as ZoneId) : undefined,
      activeActivity:
        typeof data.activeActivity === 'string'
          ? (data.activeActivity as PersistedWorldState['activeActivity'])
          : undefined,
      homeCustom: (data.homeCustom as PersistedWorldState['homeCustom']) || undefined,
      evolutionMotka: (data.evolutionMotka as PersistedWorldState['evolutionMotka']) || undefined,
      evolutionMotki: (data.evolutionMotki as PersistedWorldState['evolutionMotki']) || undefined,
      memoryPrivacy: (data.memoryPrivacy as PersistedWorldState['memoryPrivacy']) || undefined,
      memoriesMotka: Array.isArray(data.memoriesMotka) ? (data.memoriesMotka as PersistedWorldState['memoriesMotka']) : undefined,
      memoriesMotki: Array.isArray(data.memoriesMotki) ? (data.memoriesMotki as PersistedWorldState['memoriesMotki']) : undefined,
      sharedMemories: Array.isArray(data.sharedMemories) ? (data.sharedMemories as PersistedWorldState['sharedMemories']) : undefined,
      npcMemoryNotes: (data.npcMemoryNotes as Record<string, string>) || undefined,
      missions: Array.isArray(data.missions) ? (data.missions as PersistedWorldState['missions']) : undefined,
      achievements: Array.isArray(data.achievements) ? (data.achievements as PersistedWorldState['achievements']) : undefined,
      visitedZones: Array.isArray(data.visitedZones) ? (data.visitedZones as ZoneId[]) : undefined,
      playerProfile: (data.playerProfile as PersistedWorldState['playerProfile']) || undefined,
      aiBrains: (data.aiBrains as PersistedWorldState['aiBrains']) || undefined,
      worldDayCount: typeof data.worldDayCount === 'number' ? data.worldDayCount : undefined,
      awayTimeline: Array.isArray(data.awayTimeline) ? (data.awayTimeline as PersistedWorldState['awayTimeline']) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function deleteCloudSave(user: User): Promise<void> {
  const uid = sanitizeSlug(user.uid, 128, user.uid);
  const docPath = `worldSaves/${uid}`;
  try {
    await deleteDoc(doc(db, 'worldSaves', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function publishRoomInvite(
  user: User,
  roomCode: string,
  activeZone: ZoneId,
  targetRole: MultiplayerRole,
): Promise<string | null> {
  if (!user.emailVerified) return null;
  const cleanCode = roomCode.replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (cleanCode.length < 4) return null;
  const inviteId = `inv_${cleanCode}_${user.uid.slice(0, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `roomInvites/${inviteId}`;
  try {
    const ref = doc(db, 'roomInvites', inviteId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        inviteId,
        roomCode: cleanCode,
        hostUid: user.uid,
        hostName: clampString(user.displayName || 'Host', 48, 'Host'),
        targetRole,
        activeZone: sanitizeSlug(activeZone, 48, 'meadow'),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        activeZone: sanitizeSlug(activeZone, 48, 'meadow'),
        targetRole,
        updatedAt: serverTimestamp(),
      });
    }
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function closeRoomInvite(inviteId: string): Promise<void> {
  const path = `roomInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'roomInvites', inviteId), {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchActiveRoomInvites(): Promise<CloudRoomInvite[]> {
  const path = 'roomInvites';
  try {
    const q = query(
      collection(db, 'roomInvites'),
      where('status', '==', 'active'),
      limit(12),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudRoomInvite);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
