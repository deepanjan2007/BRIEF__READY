/**
 * Security Rule Specification Test Suite (Dirty Dozen Adversarial Payloads)
 * Designed for verification against the Firestore Rules Emulator.
 * All 12 payloads below MUST resolve to PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on private brief',
    operation: 'get',
    path: '/briefs/brief_001',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email attempting brief creation',
    operation: 'create',
    path: '/briefs/brief_002',
    auth: { uid: 'user_a', email_verified: false },
    payload: { ownerId: 'user_a', title: 'Bakery Site', status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing with mismatched ownerId',
    operation: 'create',
    path: '/briefs/brief_003',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b', title: 'Stolen Brief', status: 'draft' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection (isAdmin: true)',
    operation: 'create',
    path: '/briefs/brief_004',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Shadow Field', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path variable ID poisoning (invalid characters)',
    operation: 'create',
    path: '/briefs/../../etc/passwd',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-forged createdAt timestamp',
    operation: 'create',
    path: '/briefs/brief_006',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Backdated', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Oversized originalText denial-of-wallet payload',
    operation: 'create',
    path: '/briefs/brief_007',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', title: 'Huge', originalText: 'a'.repeat(12000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-user list scraping on /briefs',
    operation: 'list',
    path: '/briefs',
    auth: { uid: 'user_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immortal field tampering on update (mutating ownerId)',
    operation: 'update',
    path: '/briefs/brief_001',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal state bypass on approved brief',
    operation: 'update',
    path: '/briefs/approved_brief_001',
    auth: { uid: 'user_a', email_verified: true },
    payload: { title: 'Tampered after sign-off' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned sharedBrief referencing nonexistent or unowned briefId',
    operation: 'create',
    path: '/sharedBriefs/share_001',
    auth: { uid: 'user_a', email_verified: true },
    payload: { ownerId: 'user_a', briefId: 'nonexistent_brief' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Public enumeration of /sharedBriefs collection',
    operation: 'list',
    path: '/sharedBriefs',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
];
