# Communion Tracker — Milestone 1 Baseline (FROZEN)

**Freeze commit:** `1a0b7c6` — `feat(pcea-connect): close communion tracker specification gaps` (40 files, +4152/−40) on branch `release`, parent `dd87d52`.
**Frozen:** 2026-10-06. Pre-existing accumulated work outside the communion milestone remains uncommitted in the worktree (84 modified / 34 untracked / 9 deleted paths) and is intentionally untouched.

## What the commit contains

- Backend `modules/communion/**` (event lifecycle, eligibility, verify→confirm pipeline, manual fallback, void, report, records listing), `MemberCredentialService` (HMAC MC1 credential + ZXing QR), `shared/audit` (append-only audit), `shared/security/TenantGuard`, machine-readable error codes (`ApiResponse.code` + `CommunionErrorCodes`), verify rate-limit bucket, migrations V055/V056/V057, `CommunionTrackerIntegrationTest`.
- Frontend member history page, elder scanner (Recent panel, §31 error-code UX), admin console, `lib/communion.ts`, `apiErrorCode`, communion nav entry, Church-ID card language, seed with eligible/PENDING/RESTRICTED demo members.
- Docs: `COMMUNION_*.md` (6) + `SACRAMENT_LIFECYCLE.md`.

## Verified state at freeze

| Check | Result |
|---|---|
| Backend tests | **62 tests / 0 failures / 1 skipped** (13 suites) |
| `gradlew compileKotlin` | PASS |
| `npx tsc --noEmit` | PASS |
| `npx eslint src` | PASS |
| `npx next build` | PASS |
| Security probes (`.freebuff/communion-e2e-probes.mjs`) | **11 / 0** |
| Spec-gap probes (`.freebuff/spec-gap-probe.mjs`) | **15 / 0** |
| Live browser flow | PASS — login → OPEN event → verify QR → record → Recent panel updates → duplicate shows §31 message |

Migrations through **V057**. Runtime: backend `:8090` (launcher `local` profile, H2 in-memory, seeded), frontend `:3000`.

## Reproducibility

```text
git checkout 1a0b7c6                      # milestone content only; Era-A work stays in the worktree
powershell -File .freebuff/start-backend.ps1   # backend :8090 (env from launcher)
node frontend/scripts/seed-demo.mjs       # idempotent demo data (fresh DB: ~51 created, 0 failed)
node .freebuff/communion-e2e-probes.mjs   # expect 11/0
node .freebuff/spec-gap-probe.mjs         # expect 15/0
powershell -Command ".\gradlew.bat test --console=plain"   # expect 62/0/1
cd frontend && npx tsc --noEmit && npx eslint src && npx next build
```

Note: the commit tree compiles/tests against the full worktree; Era-A files were excluded by design, so a bare `git worktree` checkout of `1a0b7c6` alone is not the supported run configuration — the worktree is the run configuration until Era-A is committed separately.

## Known AMBER items (unchanged by the freeze)

| Item | Why AMBER |
|---|---|
| NFC | Reader abstraction + explicit 400 path only; no NFC hardware in this environment — GREEN requires real-device validation (Milestone 2 workstream) |
| Offline recording | Idempotency keys + duplicate-safe recording live; encrypted offline queue not yet implemented (Milestone 2) |
| Multi-congregation | Scoping enforced & tested; full A/B administration workflow validation in Milestone 2 |
| Sacrament requirements engine | Designed in `SACRAMENT_LIFECYCLE.md`, not implemented |

## Environment limitations

1. Launcher backend runs H2 in-memory → **every restart requires re-seeding**.
2. Rate-limit counters are per-instance (in-memory).
3. Audit-derived report counters are best-effort by design (audit never blocks the business action).
4. `.freebuff/` is gitignored: probe scripts are workspace tools, not repository artifacts (they remain on disk and are referenced by this doc).
