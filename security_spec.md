# Motka & Motki: Beyond Reality — Firestore Security Specification

## 1. Data Invariants & Trust Model
1. **Default-Deny Catch-All**: All paths not explicitly permitted are denied at top-level.
2. **Verified Users Only**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Split Collection**: Public profiles (`/users/{userId}`) and Personal ID lookup cards (`/playerTags/{tagId}`) never store `email`, phone numbers, or personal PII. Sensitive PII lives exclusively at `/users/{userId}/private/info` (`isOwner(userId)` only).
4. **Cloud Save Ownership**: `/worldSaves/{userId}` is strictly owner-only (`get`, `create`, `update`, `delete`), `list: false`, immutable `ownerId` and `createdAt`, `updatedAt == request.time`.
5. **Friendship Canonical Integrity & Master Gate**: `/friendships/{pairId}` enforces `pairId == uidA + '_' + uidB` with `uidA < uidB`, `requestedBy == request.auth.uid`, and `status == 'pending'` on create. Only the recipient can transition `pending -> accepted`. `/privateChats/{pairId}/messages/{msgId}` enforces the Master Gate via `get(/databases/$(database)/documents/friendships/$(pairId)).data.status == 'accepted'`.
6. **Squad Group Membership Gate & Bounded Arrays**: `/squadGroups/{groupId}` caps `memberUids.size() <= 20`, blocks listing unless `request.auth.uid in resource.data.memberUids`, and gates `/squadGroups/{groupId}/messages/{msgId}` on parent membership (`request.auth.uid in get(...).data.memberUids`).
7. **Terminal State Locking on Invites**: `/roomInvites/{inviteId}` once `'closed'` cannot reopen.
8. **Strict Schema & Size Caps**: Every string enforces `.size()` limits and IDs enforce `^[a-zA-Z0-9_\\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Cloud Save Read**: Unauthenticated client tries `get(/worldSaves/user123)`.
2. **Cross-User Cloud Save Read**: User B tries `get(/worldSaves/userA)`.
3. **Owner Spoofing on Create**: User B tries creating `/worldSaves/userB` with `ownerId: "userA"`.
4. **Shadow/Ghost Field Injection**: User A creates `/playerTags/MM-TEST1` with `{ isAdmin: true }`.
5. **Unverified Email Spoof**: User A with `email_verified: false` tries updating `/users/userA`.
6. **PII Scraping on `/private/info`**: User B tries `get(/users/userA/private/info)`.
7. **Scraping / Enumerating PlayerTags**: User B tries `list(/playerTags)` to harvest all users.
8. **Fake Client Timestamp**: User A sets `createdAt` or `updatedAt` to a past timestamp instead of `request.time`.
9. **Unauthorized Private Chat Read/Write**: Non-friend User C tries reading or posting to `/privateChats/userA_userB/messages/m1`, or sending DM while friendship is still `pending`.
10. **Self-Accepting Pending Friend Request**: Requester User A tries updating `/friendships/userA_userB` from `pending` to `accepted` themselves.
11. **Bounded List Exhaustion**: User A creates `/squadGroups/SQ-1` with 50 `memberUids` or updates `visitedZones` with 60 elements.
12. **Terminal State Bypass**: Host tries reopening closed `/roomInvites/{inviteId}` or reverting `accepted` friendship.
