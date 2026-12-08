# PCEA Connect: Roadmap to Production

Date: 7 December 2026
Goal: finish everything that can be built and tested without outside access, so that the only remaining steps are **M-Pesa payment credentials** and **DNS/TLS for the domain**.

Effort is in working days for one developer. "Done" means built, tested and documented.

---

## Where the project stands

| Area | Status |
|---|---|
| Backend (Kotlin, Spring Boot, 25 modules) | Runs. Migrations verified on PostgreSQL 16. 59 of 62 tests pass (3 need network access). |
| Frontend design | One ivory design on all pages, dark mode, responsive from 375px to 1440px |
| Member screens on real data | All member screens read the API. Production builds (`NEXT_PUBLIC_DEMO_MODE=false`) show no sample content. |
| Login | Email and password work end to end. Google, phone OTP and two-factor are shown as "Prepared". |
| Deployment | Production Docker Compose and nginx config exist. Build script fixed. Never run on a real server. |
| Payments | Simulation mode works. Live M-Pesa needs Daraja credentials (out of scope here). |
| Domain | `pcea-connect.com` does not resolve (out of scope here). |

---

## Phase 1: UI/UX and responsiveness (done)

Details are in `docs/UI_UX_CHANGE_LOG.md`.

- [x] One design system across all pages
- [x] Dark mode with colour bleed transition
- [x] "All sections" menu, role filtered leadership tools
- [x] Real data on Home, Profile, Smart Card, notifications and header
- [x] Responsive sweep: 34 pages x 3 sizes x 2 themes, all passing
- [x] Production build passes
- [x] Docker build blockers fixed (`gradlew`, `.dockerignore`)
- [x] Migrations verified on PostgreSQL 16 in production mode

## Phase 2: Finish real data on the remaining screens (done)

Details are in `docs/UI_UX_CHANGE_LOG.md`, sections 18 to 26.

| # | Task | Effort | Depends on |
|---|---|---|---|
| 2.1 ✓ | Fix `GET /api/church/congregations` (500 without `parishId`), add a public list endpoint for the directory | 0.5 | |
| 2.2 ✓ | Explore (church directory and church pages) from the API instead of the built-in list | 1 | 2.1 |
| 2.3 ✓ | Ministries: list, "my ministries", join requests and ministry pages from `/api/ministries/*` | 1 | |
| 2.4 ✓ | Live: streams and sermons from `/api/livestream` and `/api/media/sermons`, empty states when none | 0.5 | |
| 2.5 ✓ | Giving: church picker from the API; history already live | 0.5 | 2.1 |
| 2.6 ✓ | Profile editing saves through `PUT /api/members/{id}/profile`; create the profile on first read (currently returns "Profile not found") | 0.5 | |
| 2.7 ✓ | A build flag `NEXT_PUBLIC_DEMO_MODE` so production builds never show the demo session or role switcher | 0.5 | |

**Exit check:** a newly registered member sees no sample content anywhere; the automated sweep passes.

**Result:** met. In a production build a new member and a signed-out visitor were checked on 20 pages (desktop light, phone dark): no sample content, no role switcher, no demo strip, no script errors, no sideways overflow. Personal pages (Profile, Smart Card, Giving) send signed-out visitors to the login page. Backend 59 of 62 (the same 3 Bible tests that need network).

**Decisions made instead of open questions:**

1. Joining a congregation stays instant. It only sets the member's home church. Their membership status stays "pending" until parish staff verify it, and a member cannot change that status themselves (tested).
2. Announcements are now scoped to the congregation (3.5).
3. Giving still goes through the payment simulation in real mode, and the screens say so. Live M-Pesa needs the Daraja credentials (Phase 4 and 7). This is the only item that needs someone outside the team.

## Phase 3: Backend correctness and tests (1 to 2 days)

| # | Task | Effort |
|---|---|---|
| 3.1 ✓ | Return 400, not 500, for missing or invalid request parameters (`GlobalExceptionHandler`). Done in Phase 2. | 0.25 |
| 3.2 ✓ | The Bible tests use a local stand-in for the Bible provider, so the suite passes offline and in CI. Change log section 29. | 0.5 |
| 3.3 ✓ | Playwright test of a new member's journey (register with a church, sign in, Home, profile edit, simulated gift, sign out), run in CI. It found and fixed four bugs. Change log section 31. | 0.5 |
| 3.4 ✓ | `.github/workflows/ci-cd.yml` rewritten: runs the backend tests (including PostgreSQL migrations), frontend checks and Docker image builds on `main` and `Iyann`. Rehearsed locally; confirm the first run on GitHub. Change log section 30. | 0.5 |
| 3.5 ✓ | Church isolation: a member only sees their own church's announcements, prayer requests, events, streams and ministry content, plus national notices and public information. Search no longer exposes contact details. Change log section 27. | 1 |
| 3.6 ✓ | Tests: `ChurchScopingIntegrationTest`, 8 tests covering church isolation and the Phase 2 endpoints | 0.5 |
| 3.7 ✓ | Refusals of another member's records (attendance, giving, profile, a child account) now return 403 instead of 400, so the app can tell "not allowed" from "bad input". Change log section 28. | 0.25 |
| 3.8 ✓ | Recordings belong to a church, like streams, and every stream and recording can carry its service language (for example English or Kikuyu). Only a platform administrator publishes national recordings. Change log section 28. | 0.25 |

Progress: Phase 3 done. Backend 72 of 72 with no internet access, plus the PostgreSQL migration test (73 in CI). All 41 migrations up to V060 verified on PostgreSQL 16.

**Exit check:** backend all green, Playwright suite green, CI green.

## Phase 4: Accounts and messaging (1 to 2 days of code, plus credentials)

| # | Task | Effort | Needs |
|---|---|---|---|
| 4.1 | Email sending for verification and password reset: test the full flow against a test SMTP inbox | 0.5 | SMTP credentials from the church for production |
| 4.2 | Hide "Prepared" sign-in buttons (Google, phone OTP) in production until their keys are configured | 0.25 | |
| 4.3 | SMS notifications through Africa's Talking (code exists): end to end test in sandbox | 0.5 | Africa's Talking sandbox key |
| 4.4 | Two-factor sign-in (optional for launch) | 2 | |
| 4.5 ✓ | Installable app (PWA): the chosen "Word and Flame" logo as the app icon, offline page, install card. Change log section 35. | 0.5 | |

## Phase 5: Production hardening (2 to 3 days)

| # | Task | Effort |
|---|---|---|
| 5.1 | Build and run the full Docker Compose stack on the target server (or any machine with Docker Hub access); fix what it reports | 0.5 |
| 5.2 | Generate new production secrets (`JWT_SECRET`, database password). The secret in the shared `.env` must not be reused. | 0.25 |
| 5.3 | Database backups: schedule `daily-backup.sh`, store copies off the server, test one restore | 0.5 |
| 5.4 | Monitoring: uptime check on `/api/health`, log rotation, an alert email | 0.5 |
| 5.5 | Bootstrap admin account through `APP_BOOTSTRAP_ADMIN_EMAIL`; remove demo seed accounts from production | 0.25 |
| 5.6 | Performance: one ministry list request instead of one per ministry; image sizes; check Lighthouse on a 3G profile | 0.5 |
| 5.7 | Update outdated docs (`docs/06-Frontend.md`, `docs/TechDebt.md`) | 0.25 |

**Exit check:** the stack starts from scratch on the server with one command and passes its health checks; a restore from backup works.

## Phase 6: Launch readiness (outside development, run in parallel)

| # | Task | Owner |
|---|---|---|
| 6.1 | Data protection and safeguarding review before real children's (Sunday School) data | Church leadership |
| 6.2 | Load the real church directory, services and leaders | Parish office |
| 6.3 | Pilot with one congregation: one week of real use, collect feedback | Project owner |

## Phase 7: The two remaining items (outside this work)

| Item | What is needed | Then |
|---|---|---|
| M-Pesa payments | Daraja consumer key and secret, passkey, shortcode, callback URL and secret | Set them in `.env.prod`, switch `PAYMENT_MODE` to live, test with a small real payment |
| DNS and TLS | Point `pcea-connect.com` at the server | Follow `docs/DEPLOYMENT_RUNBOOK.md` steps 2 to 4 (nginx bootstrap, certbot, TLS config) |

---

## Timeline

| Week | Work |
|---|---|
| Week 1 | Phase 2 (real data everywhere) and Phase 3 (tests green) |
| Week 2 | Phase 4 (email, sign-in cleanup) and Phase 5 (server, backups, monitoring) |
| Week 2 onward | Phase 6 in parallel; Phase 7 as soon as credentials and DNS arrive |

Total development effort before only payments and DNS remain: about **8 to 11 working days**.

## Not needed for launch (roadmap v1.5 and later)

Swahili and English language switch, committee management, church assets, unified calendar, document centre, PDF reports, giving to specific funds, Bible search and offline reading, workforce management, NFC cards, native mobile apps.
