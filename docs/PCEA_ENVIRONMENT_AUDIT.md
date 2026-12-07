# PCEA Environment Audit — Phase 0

**Date:** 11 November 2026
**Method:** read-only inspection of the filesystem, Git metadata, the running PostgreSQL instance, Docker CLI/WSL state, and repeatable build/test commands. Nothing was reset, cleaned, stashed, merged, deleted or committed. The only writes were build outputs (`build/`, Gradle cache on E:) and this document.

**Status:** Phase 0 complete. Six decisions are required from Harrison before Phase 1 (§10).

---

## 1. Repository inventory

| # | Path | Role | Verdict |
|---|---|---|---|
| 1 | `C:\Users\thrillerpark\Desktop\pcea-connect-git` | **PCEA Connect** — Kotlin/Spring Boot backend, Next.js frontend, Android shell, nginx, Docker Compose, docs | **Canonical.** Only repo with the full Connect source and remote |
| 2 | `C:\Users\thrillerpark\Desktop\Flagship Projects\pcea-works` | **PCEA Works** — FastAPI + Vite/React marketplace | **Canonical for Works.** Separate product, separate remote |
| 3 | `...\pcea-works\.demo-v1` | Linked Git worktree of #2 on branch `v1.0-demo` | **Canonical demo tree for Works** |
| 4 | `C:\Users\thrillerpark\Desktop\pcea-connect-frontend-git-backup` | June-era local Git backup, branch `master` | **Non-canonical.** Reference only |
| 5 | `C:\Users\thrillerpark\Desktop\Flagship Projects\pcea-connect` | 2 files: `gradle/wrapper/gradle-wrapper.jar` + `.freebuff/` | **Empty stub — not a project.** Leave untouched |
| 6 | `C:\Users\thrillerpark\Desktop\Flagship Projects\pcea-connect-lib-backup` | Library backup directory | Not a repo; not needed for the build |
| 7 | `E:\my projects\pcea-connect` | An **existing copy on the external drive** | **Name collision risk** for the migration destination (§9) |

Connect and Works are **not interchangeable**. Connect is the church platform (identity, membership, worship, giving, communion, Sunday School). Works is the employment/economic-empowerment product with its own accounts, database schema and stack. There is no shared code and no shared identity today; the only link is a navigation URL from Connect `/works` to the Works frontend (`NEXT_PUBLIC_WORKS_URL`).

---

## 2. Git preservation report

### 2.1 PCEA Connect (`pcea-connect-git`)

| Item | Value |
|---|---|
| Current branch | `release` |
| HEAD | `1a0b7c6` — feat(pcea-connect): close communion tracker specification gaps (2026-10-06) |
| Commits in history | 8 (initial commit 2026-07-06) |
| Remote | `https://github.com/AD-Group-Africa/pcea-connect-project.git` |
| Branches | local `main`, `release`; remote `origin/main` (`origin/HEAD`), `origin/release` |
| Local-only commits | **2 unpushed on `release`**: `dd87d52`, `1a0b7c6` |
| Uncommitted work | **153 entries** — ~109 modified, ~40 deleted, 4 untracked (see 2.3) |
| Stashes | none |
| Submodules | none |
| Git LFS | not used (no `.gitattributes`) |
| Tracked secrets | **none** — only `.env.example` is tracked; `.env`, `.env.production`, `frontend/.env.local`, `application-local.yml` are ignored |
| Repo size | 1.1 GB total; 7.3 MB `.git`, 1003 MB `frontend` (631 MB `node_modules`, 353 MB `.next`), 52 MB `android-shell`, 7.4 MB `build/` |

**Preservation verdict:** the 153 uncommitted entries are the real current state of the product. Several are *intentional deletions* already recorded in `docs/PCEA_DELIVERY_REPORT.md` (legacy dashboard pages moved to `archive/legacy-dashboard/`). None of this exists in any commit — losing the working tree would lose the current member experience. **It must be copied byte-for-byte, not cloned from GitHub.**

### 2.2 PCEA Works (`Flagship Projects\pcea-works`)

| Item | Value |
|---|---|
| Worktrees | main tree `73bfbaf` @ `integration/demo`; `.demo-v1` @ `v1.0-demo` `2426411` |
| Branch HEAD | `integration/demo` — 73bfbaf "merge: integrate Alvin's demo branch" (2026-07-14) |
| Commits | 4 |
| Remote | `https://github.com/AD-Group-Africa/pcea-works-project.git` |
| Branches | local `integration/demo`, `main`, `master`, `v1.0-demo`; remote `origin/demo`, `origin/main`, `origin/v1.0-demo` |
| Uncommitted work | 105 entries — **almost entirely tracked build artifacts** (`backend/build/**`, `backend/.gradle/**`), plus `.gitignore` and `backend/build.gradle.kts` |
| Worktree-local changes (`.demo-v1`) | `AuthLayout.tsx`, messaging page-size fix, `vite.config.ts` tunnel hosts, untracked `docker-compose.override.yml` |
| Size | 436 MB (`.demo-v1`); 0 tracked `node_modules`/`build` files in the demo worktree |
| Tracked secrets | none; `.env.prod` exists on disk and is ignored |

**Hygiene issue:** the main Works tree tracks Gradle build output (105 modified binaries), which pollutes `git status` and makes "uncommitted work" unreadable. `.demo-v1` is clean by comparison. Not touched in this phase.

### 2.3 Connect — nature of the uncommitted change set

- **New member experience** (`frontend/src/app/(member)/**`): Home, Explore, Live, Giving, Profile, Smart card, Ministries, Works — the presentation-facing product.
- **Rebrand/design system**: `globals.css`, `brand.ts`, `pcea-logo.tsx`, `layout.tsx`, `error.tsx`, legal pages.
- **Backend additions**: communion module + `V055`–`V057`, `audit_log`, `TenantGuard`, rate-limit changes, `GlobalExceptionHandler`.
- **Removals**: legacy `(dashboard)` giving/profile/ministries/works pages and the old marketing `app/page.tsx` (archived, not lost).
- **Config**: `docker-compose.prod.yml`, `frontend/Dockerfile`, `next.config.ts`, `nginx.conf`, android shell strings.

### 2.4 Documentation drift (do not trust dates)

`CONNECT_PRODUCTION_READINESS.md` (24 Sep) claims 41 passing backend tests and a full production build; `PCEA-ECOSYSTEM-READINESS.md` (4 Nov) says the Connect backend was never started and all member journeys run on a demonstration session; `PCEA_CONNECT_README.md` claims 35 tests. All three describe **different moments**. This audit supersedes them for measured facts.

---

## 3. Runtime inventory

| Component | State | Evidence |
|---|---|---|
| Docker Desktop CLI | 29.2.1 installed | `docker --version` |
| **Docker engine** | **NOT RUNNING** | `npipe:////./pipe/dockerDesktopLinuxEngine` missing; `com.docker.service` = Stopped/Manual |
| WSL | **`docker-desktop` distro not listed**; only `podman-uosserver` (stopped) | `wsl -l -v` |
| Containers / networks / volumes | **Unverifiable while the engine is down** | `docker ps/netstat/volume ls` all fail |
| PostgreSQL | **Running as a Windows service** `postgresql-x64-15`, listening `0.0.0.0:5433` (PID 7788) | `netstat`, `Get-Service`, `psql` |
| Redis | Not running | no listener on 6379 |
| MinIO | Not running | no listener on 9000/9001 |
| Mailpit | Not running | no listener on 8025 |
| Port 8080 | **Reserved by a Windows `portproxy`** → `172.21.254.83:8080` (WSL), not an app | `netsh interface portproxy show all` |
| Port 8090 | Free — this is the documented backend port (`.freebuff/dev-backend.bat`) | no listener |
| Java | Temurin 21.0.9 LTS | `java -version` |
| Node / npm | 24.19.0 / 11.14.1 | `node --version` |
| Gradle | **No `gradle` on PATH; no `gradlew` (POSIX) script — only `gradlew.bat` + wrapper 8.5** | `ls gradlew`, `gradle --version` |
| Python | 3.14.4 (+ existing `apps/api/.venv` for Works) | `python --version` |
| Tunnel binaries | `ngrok.exe` + `cloudflared.exe` present | `%LOCALAPPDATA%` |
| Android emulator | Not verified (was blocked previously by disk space) | — |

**Docker volume caution.** Earlier reports reference containers `demo-v1-db-1`, Redis, MinIO and Mailpit on this machine. With the engine stopped and the `docker-desktop` WSL distro absent from `wsl -l -v`, their **existence cannot be confirmed**. Nothing will be pruned, recreated or initialised until Docker is started and the existing volumes are listed read-only.

---

## 4. Database and service mapping

### 4.1 Native PostgreSQL 15 — shared instance, port 5433

Databases present: `pcea`, `freebuff`, `mwananchi`, `myfairmart_dev`, `myfairmart_test`, `cliniq`, `traq`, `traq_test`, `trustmark`, `trustmark_test`, `dukapro`, `accessibledocs`, `elekeza` (+ 12 `elekeza_*` scratch/gate databases).

This instance is **shared with at least eight other projects**. PCEA must not be given a "clean slate" by recreating the cluster.

### 4.2 `pcea` database

| Item | Value |
|---|---|
| Size | 10 MB |
| Tables | 76 |
| Users rows | 5 |
| `contributions` rows | 1 |
| `contribution_statements` | present |
| `users`, `user_roles`, `user_notifications` | present |
| **`churches` table** | **absent** — church data lives in `church_locator` / `church_services` |
| **`audit_log` table** | **absent** |
| Flyway history | **stops at `050` (2026-09-02)**, baseline version 43 |
| Migrations in repo | `V001`–`V057` (V015–V057 present on disk) |
| **Gap** | **`V051`–`V057` are unapplied** (feed moderation, event tenancy, join requests, guardian accounts, communion ×3, audit log) |

`application.yml` targets `jdbc:postgresql://localhost:5433/pcea` with `ddl-auto: validate`; `application-local.yml` (gitignored) uses **in-memory H2**. So the Postgres path is the "real" one and the H2 path is the fast dev one that discards data on restart.

**Consequence:** the first Postgres boot after the migration will apply 7 migrations and validate the schema. This must be verified before any demonstration.

### 4.3 Service ownership

| Service | Owner | Kept on local machine |
|---|---|---|
| PostgreSQL 15 (5433) | Windows service, shared | Yes |
| Docker volumes (pgdata, redis, minio, mailpit) | Docker Desktop | Yes — untouched |
| Gradle / npm caches | User profile (C:), Gradle now additionally on E: | Yes (see §5) |

---

## 5. Build and test baseline (measured today)

| Check | Command | Result |
|---|---|---|
| Backend compile | `gradlew.bat compileKotlin` (GRADLE_USER_HOME on E:) | **PASS** — BUILD SUCCESSFUL in 32 s |
| Backend tests (forced rerun) | `gradlew.bat test --rerun-tasks` | **PASS** — 13 suites, **62 tests, 0 failures, 0 errors, 1 skipped**, 3 m 44 s |
| Frontend TypeScript | `npx tsc --noEmit` | **PASS** — exit 0 |
| Frontend production build | `npm run build` | **NOT RUN** — see below |
| Playwright E2E | `npx playwright test` | **NOT RUN** — needs both servers up |
| Backend boot (Postgres) | `bootRun` | **NOT VERIFIED** — not started in this phase |
| Backend health | `GET :8090/api/health` | **NO SERVICE** (nothing listening) |
| Android APK | `PCEA-Connect-Demo-v0.1.apk` present, signed | **Not rebuilt** |

**Why the frontend build was not run:** `C:` has **353 MB free of 238 GB (100% used)**, with `frontend/.next` already at 353 MB and `node_modules` at 631 MB. A Next.js production build will exceed remaining space and can corrupt `.next`. This is an environment limit, not a code failure — TypeScript passes, which is the strongest available signal until the workspace moves to a drive with space. Likewise the Android emulator cannot be provisioned.

Backend dependencies downloaded to `E:\pcea-build-cache\gradle` for these runs, deliberately: `~/.gradle` held only 3.5 MB and C: cannot absorb a Spring Boot dependency cache.

---

## 6. External drive detection

| Item | Value |
|---|---|
| Device | Disk 1 — `WDC WDS240G2G0A-00JH30`, **USB**, 240 GB |
| Filesystem | **NTFS** (correct for Git: symlinks, case, permissions) |
| Volume label | `SSD Ext` |
| Current letter | **`E:` — assigned dynamically by USB enumeration** |
| Free space | **191 GB** (33 GB used) |
| Existing content | `E:\my projects\` (14 unrelated projects incl. an older `pcea-connect`), `Phone storage` |

Capacity is sufficient: Connect source + Works = ~1.5 GB including `node_modules`, ~140 MB without.

**Risk:** a USB volume that receives a letter by enumeration can come back as `F:` or `G:`, silently breaking Docker bind mounts, IDE projects and scripts. A permanent letter must be assigned before migration. That needs administrator elevation, which requires Harrison's approval.

---

## 7. Current PCEA functionality assessment

### 7.1 There are two frontends in one repository

| Experience | Routes | Data source | Auth |
|---|---|---|---|
| **New member experience** | `(member)/` → Home, Explore, Live, Giving, Profile, Smart card, Ministries, Works | **Client-side demonstration session** (`frontend/src/lib/pcea/session.tsx`) + hardcoded sample data (`lib/pcea/data.ts`) | No backend call. A labelled demo identity; role switcher is presentation state only, disabled when a valid JWT exists |
| **Legacy dashboard** | `(dashboard)/` → Bible, Catechism, Communion, Sunday School, Members, Analytics, Attendance, Settings, Media, Sermons, Livestream, Feed, Events, Locator, Church, Search, Volunteer, Pastoral care, Notifications | Real REST calls (`lib/api.ts`) to the Kotlin backend | Real JWT (`/api/auth/*`) |

This is the single most important architectural fact for the remaining phases. **The demonstration (Phase 2/5) exercises the first column; the backend, its RBAC and its payments exist only for the second.**

### 7.2 Authentication and roles

- Real backend identity exists and is substantial: JWT access+refresh, BCrypt, email verification, password reset, office/committee composition (`Roles.kt`), congregation tenancy (`TenantGuard`), method security (`@PreAuthorize`) — and it is covered by 62 passing tests including RBAC, multi-tenancy and Sunday School privacy suites.
- The member experience does **not** use it. Its giving, membership requests and profile edits never leave the browser.
- Admin/role switching in the demo is not an escalation path (no server call is authorised from it), but it also means **role-based access cannot be demonstrated on the member journeys** until they are wired.

### 7.3 Giving / payments (Phase 3 baseline)

Existing backend (`modules/giving`): 7 files, single provider.

| Capability | State |
|---|---|
| Daraja OAuth + STK Push | Implemented; **sandbox host hardcoded** (`https://sandbox.safaricom.co.ke`), no production base-URL switch |
| Callback handling | Implemented — shared-secret path segment, `ResultCode` → status mapping (0/1032/1037/other), idempotent via terminal-state guard, audit-logged |
| Transaction references | `CheckoutRequestID` stored as `transactionRef` |
| Query / status verification | **Absent** |
| Provider abstraction / interface | **Absent** — the controller calls Daraja directly |
| IntaSend | **Absent** — zero matches in the repository |
| Payment intent model | **Absent** — a single `contributions` row doubles as intent and record |
| Receipts | **Absent** (no receipt entity/number); statements only |
| Reconciliation report | **Absent** |
| Refund / reversal representation | **Absent** (statuses: INITIATED, PENDING, COMPLETED, FAILED, CANCELLED, EXPIRED) |
| Category configuration | **Absent** — enum `TITHE, OFFERING, DONATION, PROJECT, PLEDGE` fixed in code; no event/registration categories |
| Duplicate-callback protection | **Present and correct** (terminal states are no-ops) |
| Server-side credit | **Present** — but the member UI never credits anything because it never calls the API |
| Finance admin UI | **Absent from the new shell**; the old `(dashboard)/giving` page was archived to `archive/legacy-dashboard/giving/page.tsx` |
| `confirm-payment` endpoint | Exists, `FINANCE_SPEL`-guarded, audit-logged — no UI uses it |

The demo giving page is honest (pending-only, "no money has moved", demonstration receipt with a "NOT a valid financial receipt" header) and never claims settlement.

### 7.4 Church content and ministries

Sample data covers 8 churches, service times, 5 sermons, 5 events, 4 announcements and 9 organisations. Present: **PCMF** (with the **Ikobi ria gai** initiative), **Women's Guild**, **Youth**, **YPCMF**, **JPRC**, Church School, Christian Education, Evangelism, Boys & Girls Brigade.

Everything is labelled demonstration data (`verification: "demonstration"`, "Sample Minister", "Demonstration data"). No real leadership names are invented. **No approved church/leadership/ministry content exists on this machine** — it must come from Harrison before any of it can be presented as genuine.

### 7.5 Live and media

The live page shows an honest "no live signal" state and reads a configurable stream URL (`NEXT_PUBLIC_STREAM_URL`). No broadcast provider is configured, and none should be claimed.

### 7.6 PCEA Works integration

| Item | State |
|---|---|
| Boundary | Separate application, separate accounts, separate database |
| Connect → Works | `/works` page links out via `NEXT_PUBLIC_WORKS_URL` (verified pattern; URL value is environment-specific and ephemeral) |
| Works → Connect | Sign-in page carries a "PCEA Connect" link gated on `VITE_CONNECT_URL` |
| Shared identity / SSO | **Not implemented** — documented as future |
| Shared API | **None** |
| Current runnability | **BLOCKED** — needs PostgreSQL (5432/55432), Redis, MinIO; those containers are not running |

### 7.7 Android shell

Signed WebView APK pointing at `https://pcea-connect.com` (domain still does not resolve). Build output present; no on-device verification possible today.

---

## 8. Findings and blockers

| # | Severity | Finding | Impact |
|---|---|---|---|
| B1 | **P0** | **No `gradlew` POSIX script** — only `gradlew.bat`. `Dockerfile` runs `./gradlew build -x test` | The production image **cannot build**; no Linux/CI build possible. Small fix, needs approval to commit |
| B2 | **P0** | Docker engine not running; `docker-desktop` WSL distro absent; volumes unverified | Works stack and Connect compose stack cannot start; existing-volume safety cannot be proven |
| B3 | **P0** | `C:` is 100 % full (353 MB free) | Frontend production build and Android emulator impossible; Gradle workarounds required |
| B4 | **P1** | `pcea` DB is 7 migrations behind the code (V051–V057) | Backend boot will migrate on first run; must be proven before a demo |
| B5 | **P1** | Member journeys (giving, profile, membership) never call the backend | No real auth, RBAC, payment or receipt can be demonstrated end-to-end as built |
| B6 | **P1** | No payment abstraction, no IntaSend, no receipts, no reconciliation, no refunds, no configurable categories | Phase 3 is a build, not a wiring job |
| B7 | **P2** | Android signing passphrase is committed in a tracked file (`android-shell/app/build.gradle.kts`, demo values) | Demo-only today; must move to env before any store release |
| B8 | **P2** | CORS permits `localhost:*` plus two LAN IP patterns in every profile; production origins are *appended*, never replace them | Tighten for pilot |
| B9 | **P2** | Works main tree tracks Gradle build output (105 dirty entries) | Obscures real uncommitted work during migration |
| B10 | **P3** | Three readiness documents disagree on test counts and state | Readers cannot tell what was verified when |
| B11 | **P3** | `E:\my projects\pcea-connect` already exists | Migration destination must not overwrite it |

---

## 9. Recommended execution order (evidence-based)

The directive's order is Phase 1 → 2 → 3. Evidence changes two things: **the migration must come first** because C: cannot host another production build, and **the payment foundation should precede demo wiring** so the giving page is built once, against the real payment service.

1. **Phase 1 — Migrate to the external drive** (unblocks B3, and makes every later build reproducible).
2. **Phase 1.5 — Restore the runtime**: start Docker Desktop, inventory existing containers/volumes read-only, then boot Postgres-backed Connect and apply `V051`–`V057` (B2, B4).
3. **Phase 3 — Payment infrastructure** behind a provider interface, with Daraja + IntaSend adapters, payment intents, receipts, reconciliation, audit, and a sandbox mock harness that needs no credentials (B6).
4. **Phase 2 — Complete and wire the demo** against the real API, including the finance administration screens and the member giving flow repointed to the payment service (B5).
5. **Phase 4 — Security and pilot hardening** (B7, B8), then **Phase 5 — demo script, reset and pilot checklist**.

Phase 2 work that does not touch payments (church content, ministries, Live, responsive review) can run in parallel with step 3.

---

## 10. Decisions required from Harrison

1. **External drive confirmation.** Is `E:` — volume label **`SSD Ext`**, WDC 240 GB USB SSD, 191 GB free — the intended external drive? Approve assigning it a **permanent letter (`P:`)** so mounts and IDE paths survive reconnects. This needs administrator elevation.
2. **Docker Desktop.** Authorise starting it so the existing containers and volumes can be inventoried (read-only, nothing pruned) before any migration claim is made.
3. **Migration approval.** Authorise copying both repositories to `P:\PCEA-Workspace\` with hash verification, leaving the originals untouched until Harrison approves deletion after verification.
4. **Demonstration mode.** For the full demo, do we (a) run the real backend + Postgres and wire the member journeys to it, or (b) keep the labelled client-side demonstration session for the presentation and demonstrate payments through the finance/admin surfaces? Recommendation: (a) — the mission's acceptance criteria (authentication roles verified, sandbox payment verified, receipts and reporting demonstrated) cannot be met under (b).
5. **Payment credentials.** Daraja sandbox (consumer key, secret, passkey, shortcode) and IntaSend sandbox (publishable key, secret key, webhook secret) are required to prove live sandbox settlement. Without them the adapters will be built and tested against a local mock harness, and sandbox verification stays explicitly outstanding.
6. **Approved church content.** Names, leadership, service times, contacts and ministry descriptions must come from an approved source before they replace demonstration data.

---

## 11. What was not done (deliberately)

- Nothing staged, committed, pushed, merged, reset, stashed or cleaned.
- No Docker container, network or volume created or removed.
- No database schema change, migration run, or row written.
- No file in either repository deleted or moved.
- No `.env` value read or printed.

---

## 12. Phase 1 migration amendment (verified 11 November 2026)

Harrison approved: permanent drive letter `P:`, Docker start-up for inventory, and migration with originals retained.

### 12.1 Drive

`SSD Ext` (WDC 240 GB USB, NTFS) was reassigned `E:` → **`P:`** by `Set-Partition -NewDriveLetter P` (elevated). All existing content (`my projects`, `Phone storage`) is intact. Workspace created at `P:\PCEA-Workspace\` with `pcea-connect/`, `pcea-works/`, `shared/`, `documentation/`, `scripts/`, `backups/`, `agent-workspaces/`, `logs/`.

### 12.2 Docker inventory (read-only, engine started)

- **Connect dev infrastructure exists**: `pcea-postgres-dev`, `pcea-minio-dev`, `pcea-valkey-dev`, `pcea-mailhog-dev` — all `Exited (255)` ~5 months, mounted to volumes `infrastructure_pcea_postgres_data` and `infrastructure_pcea_minio_data`. **Nothing was started, pruned or recreated.**
- **Works demo infrastructure exists**: `demo-v1-db-1`, `demo-v1-redis-1`, `demo-v1-minio-1`, `demo-v1-mailpit-1` — `Exited (255)` 4 days, volumes `demo-v1_pgdata`, `demo-v1_miniodata` intact.
- 25 containers, 6 running (all `wildguard-*`, belonging to another project), 19 images.
- **Port conflict noted**: `pcea-postgres-dev` publishes 5432, which the running `wildguard-postgres-1` already holds — starting both requires a port override.

### 12.3 Copy result

| Repo | Files copied | Bytes | Failures | Retries |
|---|---|---|---|---|
| Connect | 44,189 / 44,189 | 989.87 MB | 0 | 0 |
| Works | 65,014 / 65,014 | 1.036 GB | 0 | 0 |

### 12.4 Parity evidence

| Check | Connect | Works |
|---|---|---|
| SHA-256 of every tracked + untracked source file | **PASS** (532 files identical) | **PASS** (279 files identical) |
| HEAD commit | identical `1a0b7c6` | identical `73bfbaf` |
| Uncommitted status entries | 154 = 154 | 105 = 105 |
| Status digest (`sha256` of `git status`) | identical `fbad1d56…` | identical `394bb1d5…` |
| `git fsck` object integrity | rc 0 | rc 0 |

### 12.5 Corrections required by the move (done)

1. **Worktree link repaired.** `.demo-v1/.git` still pointed at `C:\…\pcea-works\.git\worktrees\-demo-v1`, so Git operations in the copy would have written into the *original* repository. Both the worktree pointer and `.git/worktrees/-demo-v1/gitdir` now resolve to `P:`. `git worktree list` reports both worktrees under `P:`.
2. **Docker bind mount from P: verified** — `alpine` container mounted `P:\PCEA-Workspace\pcea-connect` read-only and produced the same md5 for `settings.gradle.kts` as the host.

### 12.6 Builds from P:

- Backend `compileKotlin`: **BUILD SUCCESSFUL** (4 m 46 s), Gradle cache at `P:\pcea-build-cache\gradle`.
- Frontend `next build`: compiled successfully, but the TypeScript phase aborted with `FATAL ERROR: Zone Allocation failed - process out of memory` on the 7.8 GB machine. Re-run with `NODE_OPTIONS=--max-old-space-size=6144`.

### 12.7 Originals

`C:\Users\thrillerpark\Desktop\pcea-connect-git` and `Flagship Projects\pcea-works` remain untouched, still on branch `release` @ `1a0b7c6` and `integration/demo` @ `73bfbaf`, with their uncommitted work intact. **Nothing was deleted.** Removal awaits Harrison's explicit approval after the verified migration.

### 12.8 One intentional post-migration difference

`verify-parity.sh` reports `hash_parity=FAIL` for Connect with **533 copy files vs 532 source files**. The single difference is the new deliverable added after the copy: `docs/PCEA_DEVELOPMENT_ENVIRONMENT.md`. It is an addition, not a mutation — every source file still hashes identically, `git fsck` is clean, and the status-entry count differs by exactly that one untracked file (155 vs 154). `git status --porcelain` for the copy is the source status plus that one `??` entry.

If the originals are later deleted, this is the only content that must be carried across first.
