# PCEA JOINT DEMONSTRATION READINESS REPORT

_Generated 5 November 2026 · machine restarted since the previous session, full stack re-provisioned and re-verified_

## PCEA Connect

- **Repo / branch:** `C:\Users\thrillerpark\Desktop\pcea-connect-git` · `release` · HEAD `1a0b7c6` (152 pre-existing uncommitted entries, untouched)
- **Local URL:** http://localhost:3000 (Next.js 16 dev, `next dev -p 3000`)
- **Public HTTPS URL:** https://astylar-kory-uncontrived.ngrok-free.dev (ngrok agent → :3000)
- **Frontend status:** 200 on `/`, `/explore`, `/explore/kikuyu-parish`, `/live`, `/giving`, `/smart-card`, `/ministries`, `/works` — both locally and through the public URL; browser console clean (only dev/HMR info)
- **Backend / demo mode:** No Connect backend is running (nothing on :8080/:8090). All member journeys run on the labelled demonstration session (`DEMO SESSION`, role switcher, "payments never settle"). Unchanged from the approved implementation.
- **Critical routes:** Home dashboard, Explore directory + parish profile, Live, Giving (pending-reference only), Smart card (QR + NFC reserved), Ministries (PCMF / Women's Guild), `/works` entry page
- **Verification results:** all routes 200 via public tunnel; home renders full member dashboard; church profile renders "PCEA Kikuyu Parish"; giving page shows honest pending-state copy; smart card renders 26 inline SVGs; ministries lists all fellowships; `/works` "Open the PCEA Works demonstration" links to the live Works URL and opens it.

## PCEA Works

- **Repo / worktree:** `C:\Users\thrillerpark\Desktop\Flagship Projects\pcea-works\.demo-v1` (the brief's `Desktop\pcea-works-project\.demo-v1` path does not exist on this machine; this is the established `.demo-v1` worktree) · branch `v1.0-demo` · HEAD `2426411`
- **Working-tree changes preserved:** `AuthLayout.tsx` (institutional Connect entry point), `messaging/api.ts` (the page-size 200→100 fix, untouched), `vite.config.ts` (tunnel `allowedHosts`), untracked `docker-compose.override.yml` (db on 55432)
- **Local URLs:** frontend http://localhost:5173 · API http://localhost:8000 (`/docs` 200) · Mailpit http://localhost:8025 · MinIO 9000/9001
- **Public HTTPS URL:** https://waters-michigan-constructed-season.trycloudflare.com (Cloudflare tunnel → :5173)
- **Backend status:** uvicorn on 127.0.0.1:8000, all Vite `/api/v1/*` proxy calls 200 through the public URL
- **Database status:** `demo-v1-db-1` healthy on host port 55432; Redis, MinIO, Mailpit healthy
- **Authentication status:** verified this session through the public URL for Grace (login → home) and David (login → postings → applicant inbox showing Grace Wanjiru at "Interview"); all five accounts (Grace, Peter, David, Ruth, Mary) previously verified, seeded demo password used from project config and never printed
- **Demo accounts:** grace.wanjiru@ · peter.otieno@ · david.mwangi@ · ruth.achieng@ · mary.njeri@ — all `@demo.pceaworksafrica.com`
- **Critical journey results via public URL:** `/` (Hello, Grace — 3 latest opportunities) · `/discover` (2 opportunities, search + filters) · `/applications/mine` (4 applications, shortlisted states) · `/messages` (AD Group Africa thread) · `/notifications` (new-message alert) · `/post/mine` as David (3 live postings) · `/opportunities/cf85…/applicants` (inbox with status filters) · **CV download**: `GET /api/v1/applications/{id}/cv` → presigned URL on the public MinIO host, fetch 200 with real `%PDF` header (no localhost leak) · mobile 390 px: no horizontal overflow, console clean

## ngrok

- **Tunnel 1:** `connect → http://localhost:3000` — https://astylar-kory-uncontrived.ngrok-free.dev — 200 ✅
- **Tunnel 2:** attempted. The account's free plan resolves both declared tunnels to the single account domain (a `start --all` config produced two tunnels sharing one hostname; only one app is addressable). Documented limitation, not a fault of either app.
- **Fallback in use:** Works is served by a Cloudflare quick HTTPS tunnel (also HTTPS, no browser interstitial). The brief's alternative — a path-routing gateway (`/connect`, `/works`) — was rejected because both apps serve absolute-root assets (`/_next/*`, `/src/*`) and sub-path rewriting would require changing app architecture, which the brief forbids.
- **Public connectivity:** Connect 200, Works 200, MinIO health 200. Only frontend ports and the read-only presigned file host are public; database, Redis, MinIO admin and Mailpit are not.

## FINAL STATUS

**BOTH SYSTEMS READY FOR DEMONSTRATION**

Genuine limitations (not blockers):

1. **One ngrok endpoint on the free plan.** Works uses a Cloudflare quick tunnel instead — still public HTTPS with no interstitial. A stale quick-tunnel URL cannot be reused after a restart; links were re-issued this session and wired into both apps' env config.
2. **Connect backend not started** — the demonstration session remains the approved, labelled demo experience.
3. **CV downloads depend on `S3_PUBLIC_BASE_URL`** in `apps/api/.env` matching the current MinIO tunnel; if that tunnel is restarted, the env value and API must be refreshed.

Environment left running: Connect :3000, Works :5173, API :8000, Mailpit :8025, MinIO :9000/9001, Postgres :55432, ngrok, two Cloudflare tunnels, four Docker containers.
