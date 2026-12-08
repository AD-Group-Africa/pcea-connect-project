# PCEA Development Environment

**Established:** 11 November 2026 · **Workspace:** `P:\PCEA-Workspace\` (external SSD, permanent letter `P:`)

This document is the single operating procedure for developing PCEA from the external workspace. It supersedes the local-run notes in `.freebuff/run.md`, which describe the old `C:` layout.

---

## 1. Why the workspace looks like this

The system drive (`C:`) is a 238 GB NVMe with **under 400 MB free**. It cannot hold another `node_modules` (631 MB) or `.next` build (380 MB), and a Next.js build aborted with `Zone Allocation failed` while competing for space. Source code therefore lives on the external SSD; the operating environment (Docker, databases, runtimes, IDE) stays on the machine, exactly as the brief required.

| Location | Contents |
|---|---|
| `P:\PCEA-Workspace\pcea-connect` | PCEA Connect repository (backend, frontend, Android shell, nginx, docs) |
| `P:\PCEA-Workspace\pcea-works` | PCEA Works repository - main tree `integration/demo` |
| `P:\PCEA-Workspace\pcea-works\.demo-v1` | Linked worktree, branch `v1.0-demo` (the demonstration build) |
| `P:\PCEA-Workspace\scripts` | Start/stop, health, environment validation, migration verification |
| `P:\PCEA-Workspace\backups` | Copy logs, hash manifests, parity reports, build logs |
| `P:\PCEA-Workspace\documentation` | Cross-project documentation index |
| `P:\PCEA-Workspace\agent-workspaces` | Scratch space for agent runs |
| `P:\PCEA-Workspace\logs` | Runtime logs written by the start scripts |
| `P:\pcea-build-cache\gradle` | Gradle user home (dependency + build cache), deliberately off `C:` |

**Kept local (not migrated):** Docker Desktop and its existing volumes, native PostgreSQL 15 on port **5433**, the Java 21 / Node 24 / Python runtimes, Android SDK, IDE installations, and every other project sharing those services.

---

## 2. One-time prerequisites

1. Connect the **`SSD Ext`** SSD. It must mount as **`P:`**. If it mounts under another letter, fix it before starting anything:

   ```powershell
   Get-Partition -DriveLetter <current> | Set-Partition -NewDriveLetter P   # elevated
   ```

2. Start **Docker Desktop** (installed with `AutoStart: false`). Works needs its Postgres/Redis/MinIO/Mailpit containers.
3. Confirm the toolchain:

   ```bash
   bash P:/PCEA-Workspace/scripts/env-validate.sh
   ```

---

## 3. Startup

### 3.1 PCEA Connect

```powershell
powershell -ExecutionPolicy Bypass -File P:\PCEA-Workspace\scripts\start-connect.ps1
```

| Service | URL | Notes |
|---|---|---|
| Frontend (Next.js dev) | http://localhost:3000 | Port pinned; `predev` refuses a second instance |
| Backend (Spring Boot, `local` profile) | http://localhost:8090 | **In-memory H2** - data is lost on restart |
| Health | http://localhost:8090/api/health | Ready ~60-90 s after start |

**Port 8080 is not usable** - a Windows `portproxy` rule already listens there. The backend uses 8090 everywhere (scripts, docs, `frontend/.env.local`).

After a backend restart the H2 database is empty; re-seed before demonstrating:

```bash
cd P:/PCEA-Workspace/pcea-connect/frontend && npm run seed
```

### 3.2 Connect against PostgreSQL instead of H2

```bash
cd P:/PCEA-Workspace/pcea-connect
GRADLE_USER_HOME=P:/pcea-build-cache/gradle ./gradlew.bat bootRun   # default profile -> jdbc:postgresql://localhost:5433/pcea
```

Requires `DB_PASSWORD` and `JWT_SECRET` in `.env`. On first boot Flyway applies **V051-V057**, which the `pcea` database has not yet received (it stops at `V050`, baseline 43).

### 3.3 PCEA Works

```powershell
powershell -ExecutionPolicy Bypass -File P:\PCEA-Workspace\scripts\start-works.ps1
```

| Service | URL |
|---|---|
| Works frontend (Vite) | http://localhost:5173 |
| Works API (FastAPI) | http://localhost:8000 · docs `/docs` |
| Postgres | `localhost:55432` (container `demo-v1-db-1`) |
| Redis / MinIO / Mailpit | 6379 / 9000-9001 / 8025 |

The existing containers and volumes are reused as-is. Nothing is recreated.

---

## 4. Shutdown

```powershell
powershell -ExecutionPolicy Bypass -File P:\PCEA-Workspace\scripts\stop-connect.ps1
powershell -ExecutionPolicy Bypass -File P:\PCEA-Workspace\scripts\stop-works.ps1             # apps only
powershell -ExecutionPolicy Bypass -File P:\PCEA-Workspace\scripts\stop-works.ps1 -Containers  # apps + containers
```

The scripts stop only the PIDs they recorded. They never kill by process name.

Safely ejecting: stop both apps first, then eject `P:` from Windows. Docker does not depend on `P:`; its data stays on the local machine.

---

## 5. Health and verification

```bash
bash P:/PCEA-Workspace/scripts/health-check.sh   # workspace, services, containers, PostgreSQL
bash P:/PCEA-Workspace/scripts/env-validate.sh   # toolchain, dependencies, free space, ports
bash P:/PCEA-Workspace/scripts/verify-parity.sh  # re-prove the migration copy (originals still exist)
```

`health-check.sh` is read-only and safe to run at any time, including during a demonstration. A `[FAIL]` for a service that is intentionally stopped is expected.

---

## 6. Build and test commands (verified from `P:`)

| Goal | Command | Last result |
|---|---|---|
| Backend compile | `GRADLE_USER_HOME=P:/pcea-build-cache/gradle ./gradlew.bat compileKotlin` | PASS - 4 m 46 s |
| Backend tests | `GRADLE_USER_HOME=P:/pcea-build-cache/gradle ./gradlew.bat test --rerun-tasks` | PASS - 62 tests, 0 failures, 1 skipped |
| Frontend typecheck | `cd frontend && npx tsc --noEmit` | PASS (exit 0) |
| Frontend production build | `cd frontend && NODE_OPTIONS=--max-old-space-size=6144 npm run build` | PASS - 49 pages, `.next/BUILD_ID` written |
| E2E | `cd frontend && E2E_BASE_URL=http://localhost:3000 npx playwright test` | Not run since migration |

**Always set `GRADLE_USER_HOME=P:\pcea-build-cache\gradle`.** Without it Gradle writes a fresh dependency cache to `C:`, which fills the system disk.

**Always set `NODE_OPTIONS=--max-old-space-size=6144` for `next build`.** With the default heap the TypeScript phase aborts with `FATAL ERROR: Zone Allocation failed - process out of memory` on this 7.8 GB machine.

---

## 7. Git preservation rules

The working trees carry **uncommitted work that exists in no commit**: 154 entries in Connect, 105 in Works (mostly tracked Gradle build output in the Works main tree). Both trees were copied byte-for-byte and verified against the originals.

- Never run `git reset --hard`, `git clean`, `git checkout -- .`, `git stash` or `git pull --rebase` in these trees without Harrison's explicit instruction.
- Never commit, merge, push or deploy without authorization.
- Two local-only commits exist on `release` (`dd87d52`, `1a0b7c6`); they are not on the remote.
- The originals on `C:` are **still intact**. Do not delete them until Harrison approves - re-verify with `verify-parity.sh` first.
- Works has a second branch checked out as a worktree. Its `.git` pointer was repaired for `P:`; if the repository is ever re-copied, check it:

  ```bash
  cd P:/PCEA-Workspace/pcea-works
  git worktree list          # both trees must show P: paths
  ```

---

## 8. Agent and IDE instructions

- Open `P:\PCEA-Workspace\pcea-connect` as the Connect project (backend + frontend in one Gradle/Next project).
- Open `P:\PCEA-Workspace\pcea-works\.demo-v1` for the Works demonstration build; the parent tree is the integration branch.
- Point agent working directories at the `P:` paths above, never at `C:\Users\thrillerpark\Desktop\...`.
- Agent logs belong in `P:\PCEA-Workspace\logs` or `agent-workspaces`, not inside a repository.
- `.freebuff/run.md` inside the Connect repo now redirects to this document.

---

## 9. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Workspace not found at P:\...` | SSD disconnected or mounted under another letter | Reconnect; reassign `P:` (§2) |
| `Zone Allocation failed` / `Next.js build worker exited with code 134` | Node heap exhausted (7.8 GB RAM) | `NODE_OPTIONS=--max-old-space-size=6144` |
| `[dev] A Next.js dev server for this project is ALREADY RUNNING` | `.next/dev/lock` held by a live server | Reuse it, or stop that PID |
| Backend refuses to start: port in use | 8080 is a Windows portproxy target | Use 8090 (scripts already do) |
| `pcea-postgres-dev` fails to start | Its 5432 is held by `wildguard-postgres-1` | Use native PostgreSQL on 5433, or override the port |
| Demo data missing after backend restart | `local` profile uses in-memory H2 | Re-run `npm run seed` |
| Gradle fills `C:` | `GRADLE_USER_HOME` not set | Export the `P:` cache path |
| `robocopy` exits instantly under Git Bash | MSYS rewrote `/E`-style switches as paths | Run it through PowerShell or with `MSYS_NO_PATHCONV=1` |
| `curl` returns `000` for localhost | Corporate proxy | Add `--noproxy '*'` |
| Works CV links point at a dead host | `S3_PUBLIC_BASE_URL` in `apps/api/.env` matches an expired tunnel | Update it and restart the API |

---

## 10. Outstanding environment work

1. `Dockerfile` runs `./gradlew build -x test`, but the repository contains only `gradlew.bat`. **The production image cannot build** until a POSIX `gradlew` is added (needs approval to commit).
2. Docker Desktop is `AutoStart: false`, and the `docker-desktop` WSL distro appears only while Docker runs. Document this for Alvin rather than changing system settings.
3. `C:` remains at ~100 % capacity. It is off the build path now, but Windows updates and IDE caches are at risk.
4. The `pcea` PostgreSQL database still needs V051-V057 applied, plus a backup and restore drill before any pilot.
5. The Playwright E2E suite has not been re-run since the migration; run it with both servers up before the first demonstration.
