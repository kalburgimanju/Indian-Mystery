# Security Specification — Indian Mystery

## 1. Data Invariants
1. User profiles in `/users/{userId}` never store PII (`email`). Emails live strictly in `/users/{userId}/private/contact` and `/submissions/{submissionId}/private/meta`, accessible only to the owning user or verified admins.
2. Users cannot self-assign `role: 'admin'` on `/users/{userId}` creation or update, nor write to `/admins/{userId}`. Admin status is verified via `request.auth.token.email_verified == true` against the bootstrapped admin email or trusted `/admins/{uid}` document.
3. Candidates can only create/update `/ideas/{ideaId}` and `/submissions/{submissionId}` with `authorId == request.auth.uid`, immutable `authorId` and `createdAt`, and server-enforced `request.time` timestamps.
4. Candidates cannot set or tamper with `rank > 0`, `adminNotes`, or `lastMailedAt` on `/submissions/{submissionId}`.
5. Public showcase readers can only read `/submissions/{submissionId}` documents where `isShowcased == true`. Private draft or un-showcased submissions are restricted to the author and admins.
6. Every document ID path parameter is hardened with `isValidId()`. Every string and list has explicit `.size()` boundaries.

## 2. The "Dirty Dozen" Payloads
1. **Unverified Email Spoof**: Write to `/ideas/idea1` with `email_verified: false` -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin Role**: Create `/users/u1` with `role: 'admin'` as a regular candidate -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Write**: Create `/ideas/idea1` with extra property `isFeatured: true` -> `PERMISSION_DENIED`.
4. **Author Impersonation**: Create `/submissions/sub1` with `authorId: 'victim_uid'` -> `PERMISSION_DENIED`.
5. **Candidate Rank Tampering**: Candidate updates own `/submissions/sub1` setting `rank: 1` -> `PERMISSION_DENIED`.
6. **Candidate Admin Note Injection**: Candidate updates own `/submissions/sub1` setting `adminNotes: 'Approved'` -> `PERMISSION_DENIED`.
7. **PII Blanket Read**: Unauthenticated or non-owner user reads `/users/victim/private/contact` -> `PERMISSION_DENIED`.
8. **Private Draft Scraping**: Unauthenticated user queries `/submissions` without `isShowcased == true` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Write `/ideas/` with 300-char ID or invalid symbols `../bad` -> `PERMISSION_DENIED`.
10. **Denial of Wallet Giant String**: Create `/submissions/sub1` with `description` > 4000 chars or `techStack` > 15 items -> `PERMISSION_DENIED`.
11. **Client-Forged Timestamp**: Create `/ideas/idea1` with backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
12. **Non-Admin Mail Dispatch**: Regular candidate creates `/mail_dispatches/d1` -> `PERMISSION_DENIED`.
