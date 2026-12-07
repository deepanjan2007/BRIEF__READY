# BriefReady Security Specification (Phase 0)

## 1. Data Invariants

1. **Private Brief Ownership**: Every `/briefs/{briefId}` document belongs exclusively to `ownerId == request.auth.uid`. Unauthenticated users and other authenticated users cannot read, list, update, or delete another user's brief.
2. **Verified Write Identity**: All write operations (`create`, `update`, `delete`) require a verified Firebase Auth account (`request.auth.token.email_verified == true`).
3. **Strict Schema & Bounds**: Every string field has explicit `.size()` bounds matching `firebase-blueprint.json`. Extra/shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
4. **Immortal Fields & Server Timestamps**: `ownerId` and `createdAt` are immutable after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
5. **Terminal State Locking**: Once a brief reaches `status == 'approved'`, no further updates are permitted.
6. **Referential Integrity for Share Links**: A `/sharedBriefs/{shareId}` document can only be created by the verified owner of an existing `/briefs/{briefId}` document, contains zero owner PII, is immutable after creation, and cannot be listed by non-owners.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Collection | Expected Result |
|---|--------------|-------------------|-----------------|
| 1 | Unauthenticated read/write | `/briefs/{id}` | `PERMISSION_DENIED` |
| 2 | Unverified email creating a brief (`email_verified: false`) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 3 | Identity spoofing (`ownerId != request.auth.uid`) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 4 | Shadow field injection (`isAdmin: true` on create) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 5 | Path variable poisoning (200-char or invalid-char document ID) | `/briefs/{badId}` | `PERMISSION_DENIED` |
| 6 | Client-forged timestamp (`createdAt != request.time`) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 7 | Oversized payload / DoW (`originalText` > 10,000 chars or `overrides` > 20 keys) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 8 | Cross-user query scraping (`list` without matching `ownerId`) | `/briefs` | `PERMISSION_DENIED` |
| 9 | Update gap / immutable field tamper (changing `ownerId` or `createdAt`) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 10 | Terminal state bypass (editing a brief after `status == 'approved'`) | `/briefs/{id}` | `PERMISSION_DENIED` |
| 11 | Orphaned or stolen share link (`briefId` missing or owned by another user) | `/sharedBriefs/{id}` | `PERMISSION_DENIED` |
| 12 | Public enumeration of shared links (`list` on `/sharedBriefs` by non-owner) | `/sharedBriefs` | `PERMISSION_DENIED` |
