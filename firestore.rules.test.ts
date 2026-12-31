/**
 * Firestore Security Rules Adversarial Test Suite ("Dirty Dozen" Verification)
 * Run against Firebase Local Emulator Suite (`firebase emulators:exec`) when verifying locally.
 */
import { strict as assert } from 'assert';

export const DIRTY_DOZEN_CASES = [
  { name: '1. Unauthenticated Cloud Save Read', path: 'worldSaves/userA', op: 'get', auth: null, expectDeny: true },
  { name: '2. Cross-User Cloud Save Read', path: 'worldSaves/userA', op: 'get', auth: { uid: 'userB', email_verified: true }, expectDeny: true },
  { name: '3. Owner Spoofing on Create', path: 'worldSaves/userB', op: 'create', auth: { uid: 'userB', email_verified: true }, payload: { ownerId: 'userA' }, expectDeny: true },
  { name: '4. Shadow/Ghost Field Injection', path: 'playerTags/MM-TEST1', op: 'create', auth: { uid: 'userA', email_verified: true }, payload: { uid: 'userA', isAdmin: true }, expectDeny: true },
  { name: '5. Unverified Email Spoof', path: 'users/userA', op: 'create', auth: { uid: 'userA', email_verified: false }, payload: { uid: 'userA' }, expectDeny: true },
  { name: '6. PII Scraping on /private/info', path: 'users/userA/private/info', op: 'get', auth: { uid: 'userB', email_verified: true }, expectDeny: true },
  { name: '7. PlayerTag Enumeration via List', path: 'playerTags', op: 'list', auth: { uid: 'userB', email_verified: true }, expectDeny: true },
  { name: '8. Client-Provided Fake Timestamp', path: 'users/userA', op: 'create', auth: { uid: 'userA', email_verified: true }, payload: { createdAt: '2020-01-01T00:00:00Z' }, expectDeny: true },
  { name: '9. Unauthorized DM Without Accepted Friendship', path: 'privateChats/userA_userB/messages/m1', op: 'create', auth: { uid: 'userC', email_verified: true }, payload: { senderUid: 'userC' }, expectDeny: true },
  { name: '10. Requester Self-Accepting Pending Friend Request', path: 'friendships/userA_userB', op: 'update', auth: { uid: 'userA', email_verified: true }, payload: { status: 'accepted' }, expectDeny: true },
  { name: '11. Bounded List Exhaustion', path: 'worldSaves/userA', op: 'update', auth: { uid: 'userA', email_verified: true }, payload: { visitedZones: Array(60).fill('meadow') }, expectDeny: true },
  { name: '12. Terminal State Bypass on Closed Invite', path: 'roomInvites/inv1', op: 'update', auth: { uid: 'userA', email_verified: true }, payload: { status: 'active' }, expectDeny: true },
] as const;

export function assertDirtyDozenSpec() {
  assert.equal(DIRTY_DOZEN_CASES.length, 12);
  for (const tc of DIRTY_DOZEN_CASES) {
    assert.equal(tc.expectDeny, true, `${tc.name} must expect PERMISSION_DENIED`);
  }
}
