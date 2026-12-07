import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  analyzeBrief,
  buildDocuments,
  buildHighlightSegments,
  computeReadiness,
  type AuditFinding,
  type GeneratedDocs,
  type HighlightSegment,
} from './analyzer';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export type BriefLifecycleStatus = 'draft' | 'sent' | 'approved';

export interface SavedBriefRecord {
  id: string;
  ownerId: string;
  title: string;
  clientName: string;
  originalText: string;
  overrides: Record<string, string>;
  draftBrief: string;
  draftChecklist: string;
  draftQuestions: string;
  score: number;
  verdict: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  status: BriefLifecycleStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SharedBriefSnapshot {
  id: string;
  ownerId: string;
  briefId: string;
  title: string;
  clientName: string;
  originalText: string;
  draftBrief: string;
  draftChecklist: string;
  draftQuestions: string;
  score: number;
  verdict: string;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  createdAt?: Timestamp | null;
}

export interface AnalyzeApiResponse {
  findings: AuditFinding[];
  readiness: {
    confirmed: number;
    unclear: number;
    missing: number;
    score: number;
    verdict: string;
  };
  docs: GeneratedDocs;
  highlightSegments: HighlightSegment[];
  source: 'api' | 'local';
}

/* ---------- Blueprint-Synced Payload Sanitization ---------- */
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function generateSafeId(prefix: string): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${hex}`;
}

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function sanitizeOverridesForDb(
  overrides: Record<string, string>
): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(overrides)) {
    if (Object.keys(clean).length >= 20) break;
    if (SAFE_ID_REGEX.test(key) && typeof val === 'string') {
      const trimmed = val.trim().slice(0, 500);
      if (trimmed) clean[key] = trimmed;
    }
  }
  return clean;
}

/* ---------- Express Backend API Calls ---------- */

export async function analyzeViaBackend(
  text: string,
  overrides: Record<string, string> = {}
): Promise<AnalyzeApiResponse> {
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, overrides }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        findings: data.findings,
        readiness: data.readiness,
        docs: data.docs,
        highlightSegments: data.highlightSegments,
        source: 'api',
      };
    }
  } catch {
    // Graceful fallback to identical deterministic analyzer if offline
  }

  const trimmed = text.trim();
  const findings = analyzeBrief(trimmed);
  const readiness = computeReadiness(findings, overrides);
  const docs = buildDocuments(findings, trimmed, overrides);
  const highlightSegments = buildHighlightSegments(trimmed, findings, overrides);

  return {
    findings,
    readiness,
    docs,
    highlightSegments,
    source: 'local',
  };
}

export async function exportViaBackend(params: {
  format: 'markdown' | 'txt' | 'json';
  title: string;
  originalText: string;
  overrides: Record<string, string>;
}): Promise<boolean> {
  const res = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) return false;

  const blob = await res.blob();
  const ext = params.format === 'markdown' ? 'md' : params.format;
  const safeBase =
    params.title
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'briefready-export';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeBase}.${ext}`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

/* ---------- Firestore Persistent Briefs CRUD ---------- */

export function subscribeToUserBriefs(
  uid: string,
  onData: (briefs: SavedBriefRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'briefs';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(30)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: SavedBriefRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavedBriefRecord, 'id'>),
      }));
      // Sort newest first in client memory to avoid composite index dependency
      records.sort((a, b) => {
        const aSec = a.updatedAt?.toMillis?.() ?? 0;
        const bSec = b.updatedAt?.toMillis?.() ?? 0;
        return bSec - aSec;
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createBriefInCloud(input: {
  title: string;
  clientName: string;
  originalText: string;
  overrides: Record<string, string>;
  docs: GeneratedDocs;
  readiness: {
    score: number;
    verdict: string;
    confirmed: number;
    unclear: number;
    missing: number;
  };
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to save briefs.');

  const briefId = generateSafeId('brief');
  const path = `briefs/${briefId}`;

  const payload = {
    ownerId: uid,
    title: clampString(input.title || 'Untitled client brief', 120) || 'Untitled client brief',
    clientName: clampString(input.clientName || '', 80),
    originalText: clampString(input.originalText, 10000),
    overrides: sanitizeOverridesForDb(input.overrides),
    draftBrief: input.docs.brief.slice(0, 15000),
    draftChecklist: input.docs.list.slice(0, 15000),
    draftQuestions: input.docs.ask.slice(0, 15000),
    score: Math.min(100, Math.max(0, Math.round(input.readiness.score))),
    verdict: clampString(input.readiness.verdict || 'Draft', 60),
    confirmedCount: Math.min(50, Math.max(0, input.readiness.confirmed)),
    unclearCount: Math.min(50, Math.max(0, input.readiness.unclear)),
    missingCount: Math.min(50, Math.max(0, input.readiness.missing)),
    status: 'draft' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'briefs', briefId), payload);
    return briefId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBriefContentInCloud(
  briefId: string,
  input: {
    title: string;
    clientName: string;
    originalText: string;
    overrides: Record<string, string>;
    docs: GeneratedDocs;
    readiness: {
      score: number;
      verdict: string;
      confirmed: number;
      unclear: number;
      missing: number;
    };
  }
): Promise<void> {
  if (!SAFE_ID_REGEX.test(briefId)) throw new Error('Invalid brief ID.');
  const path = `briefs/${briefId}`;

  try {
    await updateDoc(doc(db, 'briefs', briefId), {
      title: clampString(input.title || 'Untitled client brief', 120) || 'Untitled client brief',
      clientName: clampString(input.clientName || '', 80),
      originalText: clampString(input.originalText, 10000),
      overrides: sanitizeOverridesForDb(input.overrides),
      draftBrief: input.docs.brief.slice(0, 15000),
      draftChecklist: input.docs.list.slice(0, 15000),
      draftQuestions: input.docs.ask.slice(0, 15000),
      score: Math.min(100, Math.max(0, Math.round(input.readiness.score))),
      verdict: clampString(input.readiness.verdict || 'Draft', 60),
      confirmedCount: Math.min(50, Math.max(0, input.readiness.confirmed)),
      unclearCount: Math.min(50, Math.max(0, input.readiness.unclear)),
      missingCount: Math.min(50, Math.max(0, input.readiness.missing)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBriefStatusInCloud(
  briefId: string,
  nextStatus: 'sent' | 'approved'
): Promise<void> {
  if (!SAFE_ID_REGEX.test(briefId)) throw new Error('Invalid brief ID.');
  const path = `briefs/${briefId}`;

  try {
    await updateDoc(doc(db, 'briefs', briefId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBriefFromCloud(briefId: string): Promise<void> {
  if (!SAFE_ID_REGEX.test(briefId)) throw new Error('Invalid brief ID.');
  const path = `briefs/${briefId}`;
  try {
    await deleteDoc(doc(db, 'briefs', briefId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------- Shareable Public Client Snapshot Links ---------- */

export async function createSharedBriefLink(
  brief: SavedBriefRecord
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google to share briefs.');

  const shareId = generateSafeId('share');
  const path = `sharedBriefs/${shareId}`;

  const payload = {
    ownerId: uid,
    briefId: brief.id,
    title: clampString(brief.title, 120),
    clientName: clampString(brief.clientName, 80),
    originalText: clampString(brief.originalText, 10000),
    draftBrief: brief.draftBrief.slice(0, 15000),
    draftChecklist: brief.draftChecklist.slice(0, 15000),
    draftQuestions: brief.draftQuestions.slice(0, 15000),
    score: Math.min(100, Math.max(0, Math.round(brief.score))),
    verdict: clampString(brief.verdict, 60),
    confirmedCount: Math.min(50, Math.max(0, brief.confirmedCount)),
    unclearCount: Math.min(50, Math.max(0, brief.unclearCount)),
    missingCount: Math.min(50, Math.max(0, brief.missingCount)),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'sharedBriefs', shareId), payload);
    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSharedBrief(
  shareId: string
): Promise<SharedBriefSnapshot | null> {
  if (!SAFE_ID_REGEX.test(shareId)) return null;
  const path = `sharedBriefs/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBriefs', shareId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<SharedBriefSnapshot, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
