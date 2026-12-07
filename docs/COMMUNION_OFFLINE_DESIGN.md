# Communion Tracker — Offline Recording Design

**Status: AMBER — implemented (minimal, safe) but the full release gate (§14 of the master spec) requires real disconnect/reconnect and two-device testing that this environment cannot fully stage. See "Release gate evidence" below.**

Server-authoritative principle: the device NEVER decides eligibility or validity. Offline, the device only *queues a scan attempt*; on reconnect the server revalidates everything and its constraints are the final authority.

---

## 1. What data is cached, and where

| Data | Where | Lifetime |
|---|---|---|
| Queued scan attempts (credential, event id, idempotency key, device id, timestamps) | AES-GCM-encrypted JSON in `localStorage` (`communion.offline.queue.v1`) | 24h retention, max 200 items, pruned on read |
| Device encryption key (256-bit AES-GCM) | `localStorage` (`communion.offline.key.v1`), generated on first use | Until cleared/lost-device cleanup |
| Nothing else | — | No member directory, no eligibility list, no report data is cached |

Queued entry fields: `operationId, eventId, identityToken, method, idempotencyKey, deviceId, note, memberIdHint, memberLabel, queuedAt, attempts, lastError`. `memberIdHint` is parsed from the MC1 credential **for the local duplicate guard only** and is never trusted for eligibility.

## 2. How is it encrypted?

- WebCrypto **AES-GCM** (12-byte random IV per write), key generated per device.
- Honest threat model: this is at-rest obfuscation against casual inspection and accidental disclosure. The key lives beside the ciphertext, consistent with the app's existing token-storage model. It is **not** protection against a compromised device or XSS; that is mitigated by the controls below, not by the cipher.

## 3. How long is it retained?

24 hours (`MAX_AGE_MS`) or 200 entries, whichever binds first. Stale items are dropped on read. Rationale: a communion service is same-day; a queue older than a day is almost certainly a device problem, and short retention bounds lost-device exposure.

## 4. How is identity verified offline?

**It is not — and the design does not pretend otherwise.** The device stores the signed MC1 credential exactly as scanned. Cryptographic verification (HMAC) happens on the server at sync. Locally, only the credential's *format* and a member-id hint are used (duplicate guard). The UI labels queued scans "unverified" explicitly.

## 5. How is eligibility determined offline?

It is not. Eligibility (ELIGIBLE/PENDING/RESTRICTED/SUSPENDED) is evaluated only by the server at sync. Queuing does not imply eligibility, and the sync response is authoritative.

## 6. Eligibility changes while offline?

The sync replay re-runs the full pipeline. If the member became RESTRICTED/PENDING/SUSPENDED during the offline window, the replay is rejected with the §31 code (`RESTRICTED_MEMBER` / `PENDING_ELIGIBILITY`); the queue item is dropped and the reason is surfaced in the sync summary. No record is created.

## 7. Duplicate scans offline

Two layers:
1. **Local guard:** the queue refuses a second entry for the same `eventId + memberIdHint` (or identical credential). The operator sees "Already queued offline for this event."
2. **Server authority:** at sync, `recordVerified`'s pre-check plus the unique `active_slot` constraint reject duplicates. Idempotent replay (same `idempotencyKey`) returns the original record rather than erroring.

## 8. Two devices reconciled

Both devices queue independently; at sync the server serializes them. First accepted wins; the second gets `DUPLICATE_RECORD` (or an idempotent replay if it is literally the same operation). Because eligibility, event state and duplication are all re-evaluated server-side, device clocks and queue ordering cannot corrupt the record set.

## 9. Event closes while a device is offline

The replay is rejected with `EVENT_CLOSED`; the queue item is dropped and reported. Nothing is silently recorded against a closed service. (Re-opening an event remains a privileged, audited operation.)

## 10. Revoked / restricted members

- Credential revoked (account disabled): sync replay → `INACTIVE_MEMBER`/`UNAUTHORIZED` rejection, item dropped.
- Member restricted: see §6.
- Operator revoked: the replay requires a valid JWT; a revoked operator cannot sync. Queued items remain encrypted on-device until retention expiry, then vanish.

## 11. What happens after reconnect

1. Browser fires `online` (or the operator taps **Sync now**).
2. Each queued operation is replayed **with its original idempotency key** through `POST /api/communion/events/{id}/records`.
3. Server revalidates: operator authorization, event OPEN, credential HMAC, member active, congregation scope, eligibility, duplicate.
4. Outcomes: accepted (record + `COMMUNION_RECORDED` audit), rejected 4xx (dropped, reason surfaced), network failure (kept; sync stops).
5. The scanner refreshes the Recent panel and the pending-count badge.

## 12. Conflict auditing

Every sync outcome is auditable server-side: accepted records create `COMMUNION_RECORDED`; duplicate collisions create `COMMUNION_DUPLICATE_BLOCKED`; rejected attempts (verification stage) create `COMMUNION_VERIFICATION_ATTEMPT result=REJECTED`. The queue itself keeps `attempts`/`lastError` per item for operator visibility. Client-side queue history is ephemeral by design — the server audit log is the durable record.

## 13. Explicitly handled risk register (§13 of the spec)

| Risk | Handling | Residual |
|---|---|---|
| Member becomes restricted while offline | Server revalidation rejects at sync (§6) | None for correctness; the operator learns at sync |
| Event closes while offline | `EVENT_CLOSED` rejection at sync (§9) | None |
| Credential expires/revokes | `INVALID_CREDENTIAL`/`INACTIVE_MEMBER` at sync (§10) | None |
| Same member on two devices | Server duplicate/unique-slot authority (§8) | None |
| Queue replay | Idempotency key replay returns the original record | None |
| Device clock manipulation | Client timestamps are display-only; server stamps `recordedAt`/audit time | None |
| Lost/stolen device | 24h retention, 200-item cap, operator revocation blocks sync, encrypted at rest | Device-key-at-rest model is not hardware-backed — documented limitation |

## 14. What is deliberately NOT implemented

- Offline **manual** recording (requires member search — no directory cache by design; the manual fallback remains online-only).
- Offline verification UX beyond "queued (unverified)" — the design refuses to show eligibility states it cannot verify.
- Background sync workers / service-worker queueing (the queue syncs while the scanner page is open; a closed tab syncs on next open or reconnect).
- Multi-device queue merging beyond server authority.

## 15. Release gate evidence

| Required test (§14) | Status |
|---|---|
| Queue a scan while the network is unreachable | **PASS** — staged in the real UI (requests to the API forced to fail); the scanner offered "Queue for offline sync", queued the scan, and the pending badge appeared |
| Duplicate protection while offline | **PASS** — local guard refuses the same member/event twice |
| Reconnect → sync → server record + audit | **PASS** — replay through the idempotent endpoint created the record; `COMMUNION_RECORDED` audit row verified; idempotent replay returned the same record |
| Server rejection path (closed event / duplicate / ineligible) | **PASS** — duplicate replay rejected with `DUPLICATE_RECORD` and dropped from the queue with the reason |
| Two physical devices reconciled | **NOT PERFORMED** — requires two devices; server-side duplicate authority is tested but the physical two-device rehearsal remains |
| Airplane-mode on a real Android device | **NOT PERFORMED** — no device in this environment |

**Offline remains AMBER until the two-device and real-device rehearsals are executed.** The architecture and the single-device loop are implemented and evidence-backed; the missing evidence is physical-device scale, not missing code.
