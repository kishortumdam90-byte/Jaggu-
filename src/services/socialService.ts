import type { User } from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AvatarCustomization,
  FriendRecord,
  PlayerProfile,
  PrivateChatMessage,
  SquadGroup,
  SquadGroupMessage,
} from '../types/world';

export interface PublicPlayerTagDoc {
  uid: string;
  playerTag: string;
  displayName: string;
  bio: string;
  avatar: AvatarCustomization;
}

const LOCAL_SOCIAL_KEY = 'motka_social_cache_v1';

interface LocalSocialCache {
  friends: FriendRecord[];
  dms: Record<string, PrivateChatMessage[]>;
  squads: SquadGroup[];
  squadMessages: Record<string, SquadGroupMessage[]>;
}

function readLocalSocial(): LocalSocialCache {
  try {
    const raw = localStorage.getItem(LOCAL_SOCIAL_KEY);
    if (!raw) return { friends: [], dms: {}, squads: [], squadMessages: {} };
    const parsed = JSON.parse(raw) as Partial<LocalSocialCache>;
    return {
      friends: Array.isArray(parsed.friends) ? parsed.friends : [],
      dms: parsed.dms && typeof parsed.dms === 'object' ? parsed.dms : {},
      squads: Array.isArray(parsed.squads) ? parsed.squads : [],
      squadMessages: parsed.squadMessages && typeof parsed.squadMessages === 'object' ? parsed.squadMessages : {},
    };
  } catch {
    return { friends: [], dms: {}, squads: [], squadMessages: {} };
  }
}

function writeLocalSocial(cache: LocalSocialCache): void {
  try {
    localStorage.setItem(LOCAL_SOCIAL_KEY, JSON.stringify(cache));
  } catch {
    // Ignore quota errors
  }
}

export function normalizePlayerTag(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('MM-')) return cleaned.slice(0, 12);
  if (cleaned.startsWith('MM')) return `MM-${cleaned.slice(2, 9)}`;
  return `MM-${cleaned.slice(0, 8)}`;
}

export function makePairId(uid1: string, uid2: string): string {
  return [uid1.trim(), uid2.trim()].sort().join('_');
}

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

/**
 * Publishes strictly non-PII public profile card at /playerTags/{tagId}
 * so friends can discover each other by Personal ID (MM-XXXXXX).
 */
export async function publishPlayerTag(user: User, profile: PlayerProfile): Promise<void> {
  if (!user.emailVerified) return;
  const tagId = normalizePlayerTag(profile.playerTag);
  if (!tagId || tagId.length < 5) return;
  const path = `playerTags/${tagId}`;
  try {
    await setDoc(
      doc(db, 'playerTags', tagId),
      {
        uid: user.uid,
        playerTag: tagId,
        displayName: sanitizeText(profile.displayName || user.displayName || 'Player', 48),
        bio: sanitizeText(profile.bio || '', 160),
        avatar: profile.avatar,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function lookupPlayerByTag(rawTag: string): Promise<PublicPlayerTagDoc | null> {
  const tagId = normalizePlayerTag(rawTag);
  if (!tagId || tagId.length < 5) return null;
  const path = `playerTags/${tagId}`;
  try {
    const snap = await getDoc(doc(db, 'playerTags', tagId));
    if (!snap.exists()) return null;
    return snap.data() as PublicPlayerTagDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function sendFriendRequest(
  user: User,
  myProfile: PlayerProfile,
  target: PublicPlayerTagDoc,
): Promise<FriendRecord> {
  if (!user.emailVerified) {
    throw new Error('Sign in with a verified Google account to add online friends.');
  }
  if (target.uid === user.uid) {
    throw new Error('You cannot add your own Personal ID as a friend.');
  }
  const [uidA, uidB] = [user.uid, target.uid].sort();
  const pairId = `${uidA}_${uidB}`;
  const path = `friendships/${pairId}`;
  const myIsA = uidA === user.uid;

  const docPayload = {
    pairId,
    uidA,
    uidB,
    nameA: myIsA ? sanitizeText(myProfile.displayName, 48) : sanitizeText(target.displayName, 48),
    nameB: myIsA ? sanitizeText(target.displayName, 48) : sanitizeText(myProfile.displayName, 48),
    tagA: myIsA ? myProfile.playerTag : target.playerTag,
    tagB: myIsA ? target.playerTag : myProfile.playerTag,
    status: 'pending' as const,
    requestedBy: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'friendships', pairId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    pairId,
    uidA,
    uidB,
    tagA: docPayload.tagA,
    tagB: docPayload.tagB,
    nameA: docPayload.nameA,
    nameB: docPayload.nameB,
    status: 'pending',
    requestedBy: user.uid,
    updatedAt: Date.now(),
  };
}

export async function respondFriendRequest(pairId: string, accept: boolean): Promise<void> {
  const path = `friendships/${pairId}`;
  try {
    if (accept) {
      await updateDoc(doc(db, 'friendships', pairId), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'friendships', pairId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFriendships(
  myUid: string,
  onChange: (friends: FriendRecord[]) => void,
): Unsubscribe {
  const cache = readLocalSocial();
  if (cache.friends.length > 0) {
    onChange(cache.friends);
  }

  const mapById = new Map<string, FriendRecord>();
  const mapDocToFriend = (data: Record<string, unknown>): FriendRecord => {
    const uidA = String(data.uidA || '');
    const uidB = String(data.uidB || '');
    return {
      pairId: String(data.pairId || makePairId(uidA, uidB)),
      uidA,
      uidB,
      nameA: String(data.nameA || 'Player'),
      nameB: String(data.nameB || 'Friend'),
      tagA: String(data.tagA || 'MM-PLAYER'),
      tagB: String(data.tagB || 'MM-FRIEND'),
      status: data.status === 'accepted' ? 'accepted' : 'pending',
      requestedBy: String(data.requestedBy || ''),
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
    };
  };

  const emitMerged = () => {
    const list = Array.from(mapById.values()).sort(
      (a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0),
    );
    const prev = readLocalSocial();
    writeLocalSocial({ ...prev, friends: list });
    onChange(list);
  };

  const qA = query(collection(db, 'friendships'), where('uidA', '==', myUid), limit(30));
  const qB = query(collection(db, 'friendships'), where('uidB', '==', myUid), limit(30));

  const unsubA = onSnapshot(
    qA,
    (snap) => {
      for (const d of snap.docs) {
        const rec = mapDocToFriend(d.data() as Record<string, unknown>);
        mapById.set(rec.pairId, rec);
      }
      emitMerged();
    },
    (err) => {
      console.warn('Friendships A listener:', err);
    },
  );

  const unsubB = onSnapshot(
    qB,
    (snap) => {
      for (const d of snap.docs) {
        const rec = mapDocToFriend(d.data() as Record<string, unknown>);
        mapById.set(rec.pairId, rec);
      }
      emitMerged();
    },
    (err) => {
      console.warn('Friendships B listener:', err);
    },
  );

  return () => {
    unsubA();
    unsubB();
  };
}

export async function sendPrivateMessage(
  pairId: string,
  senderUid: string,
  senderName: string,
  senderTag: string,
  text: string,
): Promise<void> {
  const clean = sanitizeText(text, 400);
  if (!clean) return;
  const msgId = `pm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `privateChats/${pairId}/messages/${msgId}`;

  const localPrev = readLocalSocial();
  const prevMsgs = localPrev.dms[pairId] || [];
  writeLocalSocial({
    ...localPrev,
    dms: {
      ...localPrev.dms,
      [pairId]: [
        ...prevMsgs.slice(-45),
        { id: msgId, pairId, senderUid, senderName, senderTag, text: clean, timestamp: Date.now() },
      ],
    },
  });

  try {
    await setDoc(doc(db, 'privateChats', pairId, 'messages', msgId), {
      id: msgId,
      pairId,
      senderUid,
      senderName: sanitizeText(senderName, 48),
      senderTag: normalizePlayerTag(senderTag),
      text: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePrivateMessages(
  pairId: string,
  onChange: (messages: PrivateChatMessage[]) => void,
): Unsubscribe {
  const cached = readLocalSocial().dms[pairId];
  if (cached?.length) onChange(cached);

  const q = query(
    collection(db, 'privateChats', pairId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: PrivateChatMessage[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          pairId,
          senderUid: String(data.senderUid || ''),
          senderName: String(data.senderName || 'Friend'),
          senderTag: typeof data.senderTag === 'string' ? data.senderTag : '',
          text: String(data.text || ''),
          timestamp: Date.now(),
        };
      });
      const prev = readLocalSocial();
      writeLocalSocial({ ...prev, dms: { ...prev.dms, [pairId]: msgs } });
      onChange(msgs);
    },
    (err) => {
      console.warn('Private chat listener:', err);
    },
  );
}

export async function createSquadGroup(user: User, name: string): Promise<SquadGroup> {
  const cleanName = sanitizeText(name, 48) || 'Motka Squad';
  const groupId = `SQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const path = `squadGroups/${groupId}`;

  const group: SquadGroup = {
    groupId,
    name: cleanName,
    ownerUid: user.uid,
    memberUids: [user.uid],
    updatedAt: Date.now(),
  };

  const prev = readLocalSocial();
  writeLocalSocial({ ...prev, squads: [group, ...prev.squads.filter((s) => s.groupId !== groupId)] });

  if (!user.emailVerified) return group;

  try {
    await setDoc(doc(db, 'squadGroups', groupId), {
      groupId,
      name: cleanName,
      ownerUid: user.uid,
      memberUids: [user.uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  return group;
}

export async function joinSquadGroupById(user: User, rawGroupId: string): Promise<SquadGroup | null> {
  const groupId = rawGroupId.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 16);
  if (!groupId) return null;
  const path = `squadGroups/${groupId}`;
  try {
    const ref = doc(db, 'squadGroups', groupId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    await updateDoc(ref, {
      memberUids: arrayUnion(user.uid),
      updatedAt: serverTimestamp(),
    });
    const data = snap.data() as Record<string, unknown>;
    const existingMembers = Array.isArray(data.memberUids) ? (data.memberUids as string[]) : [];
    return {
      groupId,
      name: String(data.name || 'Squad'),
      ownerUid: String(data.ownerUid || ''),
      memberUids: Array.from(new Set([...existingMembers, user.uid])),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeSquadGroups(
  myUid: string,
  onChange: (groups: SquadGroup[]) => void,
): Unsubscribe {
  const cached = readLocalSocial().squads;
  if (cached.length) onChange(cached);

  const q = query(
    collection(db, 'squadGroups'),
    where('memberUids', 'array-contains', myUid),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const groups: SquadGroup[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          groupId: String(data.groupId || d.id),
          name: String(data.name || 'Squad'),
          ownerUid: String(data.ownerUid || ''),
          memberUids: Array.isArray(data.memberUids) ? (data.memberUids as string[]) : [],
          updatedAt: Date.now(),
        };
      });
      const prev = readLocalSocial();
      writeLocalSocial({ ...prev, squads: groups });
      onChange(groups);
    },
    (err) => {
      console.warn('Squad groups listener:', err);
    },
  );
}

export async function sendSquadGroupMessage(
  groupId: string,
  senderUid: string,
  senderName: string,
  senderTag: string,
  text: string,
): Promise<void> {
  const clean = sanitizeText(text, 400);
  if (!clean) return;
  const msgId = `sq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `squadGroups/${groupId}/messages/${msgId}`;

  const prev = readLocalSocial();
  const prevMsgs = prev.squadMessages[groupId] || [];
  writeLocalSocial({
    ...prev,
    squadMessages: {
      ...prev.squadMessages,
      [groupId]: [
        ...prevMsgs.slice(-45),
        { id: msgId, groupId, senderUid, senderName, senderTag, text: clean, timestamp: Date.now() },
      ],
    },
  });

  try {
    await setDoc(doc(db, 'squadGroups', groupId, 'messages', msgId), {
      id: msgId,
      groupId,
      senderUid,
      senderName: sanitizeText(senderName, 48),
      senderTag: normalizePlayerTag(senderTag),
      text: clean,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeSquadMessages(
  groupId: string,
  onChange: (messages: SquadGroupMessage[]) => void,
): Unsubscribe {
  const cached = readLocalSocial().squadMessages[groupId];
  if (cached?.length) onChange(cached);

  const q = query(
    collection(db, 'squadGroups', groupId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: SquadGroupMessage[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: String(data.id || d.id),
          groupId,
          senderUid: String(data.senderUid || ''),
          senderName: String(data.senderName || 'Player'),
          senderTag: typeof data.senderTag === 'string' ? data.senderTag : '',
          text: String(data.text || ''),
          timestamp: Date.now(),
        };
      });
      const prev = readLocalSocial();
      writeLocalSocial({ ...prev, squadMessages: { ...prev.squadMessages, [groupId]: msgs } });
      onChange(msgs);
    },
    (err) => {
      console.warn('Squad chat listener:', err);
    },
  );
}
