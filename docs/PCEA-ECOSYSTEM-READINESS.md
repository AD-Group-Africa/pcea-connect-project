# PCEA Digital Ecosystem - Readiness Report

**Date:** 4 November 2026 · **Scope:** PCEA Connect + PCEA Works final demonstration sprint
**Status:** Both applications running, tested and presentation-ready

---

## 1. Running services

| Service | Address | Status |
| --- | --- | --- |
| PCEA Connect frontend (Next.js dev) | http://localhost:3000 | Running |
| PCEA Connect public URL | https://astylar-kory-uncontrived.ngrok-free.dev | 200 (ngrok, existing free endpoint/account limit) |
| PCEA Works frontend (Vite dev) | http://localhost:5173 | Running |
| PCEA Works public URL | https://christine-labels-monte-nice.trycloudflare.com | 200 (Cloudflare quick tunnel; ngrok free allows one endpoint and Connect holds it) |
| PCEA Works API (FastAPI + uvicorn) | http://localhost:8000 · docs at /docs | Running |
| PostgreSQL 16 | localhost:55432 (docker, `demo-v1-db-1`) | healthy |
| Redis 7 | localhost:6379 (docker) | up |
| Mailpit | http://localhost:8025 (docker) | up |
| MinIO | localhost:9000/9001 (docker) + public host https://fame-park-during-invest.trycloudflare.com | up |
| Connect backend (Kotlin/Spring) | :8080 | not started (unchanged from last report) |

Tunnels expose **frontend ports only**; Postgres, Redis, MinIO admin and Mailpit are not public.

## 2. Verified this sprint

**PCEA Connect** (repository `C:\Users\thrillerpark\Desktop\pcea-connect-git`, branch `release`)
- Production build passing (`npm run build`, no failures); TypeScript clean.
- Route sweep all 200 (incl. redirects `/dashboard`, `/livestream`); cross-entry `/works` live.
- All prior journeys intact (giving pending, membership request, Ikobi pledge, QR flip, role switching).
- `/works` page updated to the truthful V1.0 status with a direct "Open the PCEA Works demonstration" link (env `NEXT_PUBLIC_WORKS_URL`).
- Public URL re-verified (200) in the browser.

**PCEA Works** (repository `git@…pcea-works-project.git`, branch `v1.0-demo`, dedicated `C:\Users\thrillerpark\Desktop\Flagship Projects\pcea-works\.demo-v1` worktree)
- Backend: **335/335 pytest** passing again this session (exit 0).
- Frontend: **ruff-style lint clean**, **81/81 tests**, production build passing.
- **All five demo accounts authenticated against the live API.**
- Journey B executed end-to-end in the browser:
  - Grace: login → home feed → profile → discover/search (`bakery`) → verified job detail → applications list → application status timeline → messages → live thread.
  - Peter: login → profile → own applications; **isolation confirmed** (his single submitted application only; no Grace data anywhere).
  - David: login → businesses (Owner) → AD Group Africa page → applicants inbox → Grace's application → **CV downloaded via presigned MinIO URL (query-verified in network log)** → **application status Shortlisted → Interview persisted via `POST /status`** → sent a message in the thread → notifications.
  - Ruth: login → businesses shows **Manager** capability on AD Group Africa.
  - Mary: login → own postings under her verified individual name.
- The preserved uncommitted messaging fix (`apps/web/src/features/messaging/api.ts`, page size 200→100) is intact on `v1.0-demo`; nothing on the branch was reset.

**Cross-application navigation (verified both directions)**
- Connect `/works` (hero button) → Works public URL.
- Works sign-in page → "PCEA Connect" link (href = Connect URL, `target=_blank`), plus the institutional "Presbyterian Church of East Africa" identity line.

## 3. Modified files (complete list, with reasons)

Connect (`pcea-connect-git`):
1. `frontend/src/app/(member)/works/page.tsx` - updated to real V1.0 status; added env-configured demo link; removed dead register-interest form.
2. `frontend/.env.local` - appended `NEXT_PUBLIC_WORKS_URL` (existing `NEXT_PUBLIC_API_URL` preserved).
3. `docs/tools/build_ecosystem_presentation.py`, `docs/architecture/pcea-ecosystem.svg`, `docs/presentation-assets/*`, `docs/PCEA-Ecosystem-Demo.pptx`, `docs/PCEA-ECOSYSTEM-READINESS.md` (this file) - deliverables.
4. `frontend/scripts/crest-png.mjs` - one-shot helper that renders the crest SVG to PNG for the deck.

Works (`.demo-v1` worktree):
5. `apps/web/src/components/layout/AuthLayout.tsx` - institutional Connect entry point + PCEA identity line (gated on `VITE_CONNECT_URL`, so nothing changes when unset).
6. `apps/web/vite.config.ts` - `server.allowedHosts: [".trycloudflare.com"]` so the public tunnel can reach the dev server.
7. `apps/web/.env.local` - `VITE_CONNECT_URL` (Connect public URL).
8. `apps/api/.env` - appended `S3_PUBLIC_BASE_URL` so CV download links are signed against the public MinIO host (verified live: downloads now work through the tunnel, not just localhost).

Nothing was committed, pushed, reset or rebased in either repository.

## 4. Demonstration honesty statement

- Connect auth/databases/payments remain labelled demonstrations pending backend startup (unchanged).
- Connect ↔ Works are separate logins by design in V1.0; shared identity is documented as a future release, not claimed.
- All Works data is seeded demo data; no fabricated employers, users or traction are presented.

## 5. Remaining production integrations

1. Connect backend service + database start; real JWT flows replacing the demo session.
2. M-Pesa (Daraja) credentials + signed callback; reconciliation view.
3. Shared identity / SSO between Connect and Works.
4. Verified church registry data; leadership publication consent.
5. Streaming provider credentials for Live.
6. Production hosting for Works (Postgres/Redis/MinIO/uvicorn) with a stable domain; static MinIO public host for files.
7. NFC certification before any NFC claim; safeguarding/data-protection review.

## 6. Presentation deliverable

- `docs/PCEA-Ecosystem-Demo.pptx` - 20 slides built per the requested structure, using live screenshots from this session, the crest render and honest labelling; regeneration via `python docs/tools/build_ecosystem_presentation.py`.
- Architecture diagram: `docs/architecture/pcea-ecosystem.svg` (same content appears as a native slide).
