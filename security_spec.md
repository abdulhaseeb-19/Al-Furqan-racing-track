# Security Specification — Al Furqan Racing Practice

## 1. Data Invariants
1. No PII (email, phone, address) is stored in `/runners` or `/practiceLogs`.
2. Every read/write requires an authenticated user with `request.auth.token.email_verified == true`.
3. Only the verified Coach/Admin (`khaskhalihaseeb1@gmail.com`) can assign `role: 'coach'`, create unclaimed student profiles, or unlink/remove other runners.
4. A student claiming an unclaimed Runner ID (`claimedUid == ''`) can only bind `claimedUid` to their own `request.auth.uid` and cannot alter `role`, `runnerCode`, `displayName`, or `squad` during claim.
5. A `PracticeLog` cannot exist without a corresponding parent document in `/runners/{runnerId}`, and non-admin writes are permitted only if `/runners/{runnerId}.claimedUid == request.auth.uid`.
6. `PracticeLog` document IDs are deterministic (`{runnerId}_{YYYY-MM-DD}`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/runners` or `/practiceLogs`.
2. Unverified email (`email_verified: false`) attempting any read or write.
3. Privilege escalation: non-admin user setting `role: 'coach'` on create or update.
4. Hijacking an already-claimed Runner ID: user B setting `claimedUid: userB.uid` when `existing().claimedUid == userA.uid`.
5. Shadow field injection: adding `{ isAdmin: true }` to `/runners/{id}` or `/practiceLogs/{id}`.
6. Identity spoofing: user B writing `/practiceLogs/{runnerA}_{date}` when `runnerA.claimedUid != userB.uid`.
7. Orphaned practice log: creating `/practiceLogs/{unknownId}_{date}` when `/runners/{unknownId}` does not exist.
8. Duplicate random log ID: creating `/practiceLogs/random123` instead of `{runnerId}_{date}`.
9. Resource poisoning: injecting oversized strings or invalid regex in `runnerCode` / `displayName`.
10. Invalid `durationMinutes`: sending `0` or `9999`.
11. Client-forged timestamp: sending `createdAt` != `request.time`.
12. Blanket query scraping without `where('active', '==', true)` or `where('completed', '==', true)`.
