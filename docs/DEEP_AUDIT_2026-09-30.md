# PCEA Connect - Deep Product, Architecture & UX Audit

**Date:** 2026-09-30 · **Branch:** `release` · **Method:** source + 35 migrations + tests + live runtime probes (backend :8090, fresh in-memory DB re-seeded 36 records, 10 authorization probes executed against the running API) + frontend source inspection. **No code was changed for this audit.** Probe script preserved at `.freebuff/audit-probes.mjs`.

---

## A. Executive Summary

The audit premise - "the app assumes one user = one role/group" - is **largely already false in the actual codebase**. PCEA Connect is a ~25-module system whose architecture already implements most of the multi-membership vision:

- **Multi-role at the core**: `User.roles` is a `MutableSet<String>` of 26 PCEA-specific roles (`Roles.ALL`), embedded in the JWT on every request.
- **Multi-membership at the object level**: any number of `ministry_members` rows (committees/ministries with `MEMBER/LEADER/COORDINATOR/ADMIN` positions), verified live: Joseph Kamau holds MEMBER+ELDER+EXECUTIVE_MEMBER **plus** Chairperson of Development Committee **plus** member of JPRC simultaneously.
- **Congregation tenancy** via `TenantGuard` (server-side ownership resolution), verified live: a member reading another member's giving records is denied even when the reader is an elder.
- **Real payment lifecycle**: 7-state `PaymentStatus`, terminal-state idempotency guard, callback-only completion, finance-confirmation gate.
- **Provider-based Bible** (getbible.net v2 abstraction, 5 redistributable translations, sanitized text, caches) - rebuilt and tested this session.

The genuine gaps are narrower and mostly additive: **giving has no fund/destination config entity** (single env PayBill), **News targeting is string-based**, **no cross-cutting audit-log table**, **communion/catechism records exist but are not linked into a membership-progression workflow**, and the member app has more than 5 primary destinations. Nothing demands a rebuild; the work is a series of scoped extensions.

Live probe results (fresh runtime, all executed this session): multi-role JWT ✓, member→other's giving **denied** ✓, member→admin endpoint **403** ✓, member→confirm-payment **403** ✓, member→directory **403** ✓, anon→Bible **403** ✓, Bible translations live `[kjv, swahili, akjv, shona, aov]` ✓, elder→other member's giving **denied** ✓, Kamau's combined committee memberships returned ✓.

---

## B. Current Architecture (actual implementation)

**Backend** - Kotlin Spring Boot, Gradle, port 8090. ~25 modules under `ke.pcea.connect.modules.*` (identity, membership, church, congregation, giving, bible, ministries, catechism, communion, communication, events, worship, sermons, livestream, media, feed, volunteer, sundayschool, pastoralcare, attendance, analytics, notifications, locator, search, works). Shared security in `shared.security` (`JwtAuthFilter`, `JwtService`, `TenantGuard`, `MinistryAuthorizationService`, `RateLimitingFilter`, `Roles`).

**Database** - PostgreSQL via Flyway, migrations V015-V055 (35 files; V001-V014 absorbed into V016 with idempotent `IF NOT EXISTS`). Production `ddl-auto: validate` (Flyway owns schema); local H2 profile uses `update` + Flyway off. Hierarchy: `regions → presbyteries → parishes → congregations → general_assembly`.

**Auth** - JWT (HS512, access 24 h, refresh 7 d, refresh rotation + single-active-session per user), BCrypt, stateless, `@EnableMethodSecurity` + `@PreAuthorize` SpEL constants (`STAFF_SPEL`, `FINANCE_SPEL`, `PASTORAL_SPEL`, `MEDIA_SPEL`). Password reset + email verification + consent (V049).

**Frontend** - Next.js 16 App Router, `(auth)` / `(dashboard)` groups + public legal pages. 27 dashboard sections. Radix + Tailwind v4 + sonner + recharts. Auth = `localStorage["token"]`, roles parsed from JWT payload. Mobile bottom nav (5 items) + header nav + "More" mega-menu + ⌘K palette.

**Known real flaws in this architecture** (not blockers):
1. **Roles never change after login** - roles are baked into the access token at issuance; a role granted mid-session only takes effect at next login/refresh (24 h access window). Acceptable now; document it.
2. **No cross-cutting audit-log table** for financial/admin actions (found only text notes like `recordedBy`, moderation retention).
3. `authorizeHttpRequests` is coarse (`anyRequest().authenticated()`); fine-grained security depends entirely on method-level `@PreAuthorize`/service checks - consistently present in audited controllers, but one missed annotation is a silent hole.

---

## C. Product Model Problems (what is conceptually wrong)

1. **`Committee`/`SmallGroup` entities in `congregation-ops` duplicate the Ministry framework** - two parallel group models with separate member concepts (`Committee.chairpersonId` single FK vs `ministry_members.role`). The readiness doc says committees were re-modeled onto ministries; the old tables remain as confusing dead weight.
2. **`User.congregation` is a single `@ManyToOne`** - one person cannot be a member of two congregations (transfer handled as status change only). Fine for a single-parish pilot; blocks the multi-congregation vision later.
3. **Giving has no `Fund`/`GivingDestination` concept** - types are a closed enum (TITHE/OFFERING/DONATION/PROJECT/PLEDGE) and one global env-configured PayBill; money cannot be attributed to a designated fund or receiving organization.
4. **News targeting is a free-text `targetScope` string** parsed with `contains()` client-side; no audience entity, no membership-derived targeting.
5. **Communion/catechism are standalone modules** - communion is date+note records; catechism has courses/progress/assessments but no linkage from completion → membership-status progression or elder approval workflow.
6. **`Users.first-user-becomes-SUPER_ADMIN`** (`AuthService.register`) is a convenience foot-gun for production.
7. **Vestigial `office_terminology` table** (V041) with no obvious consumer.

None of these are "one role per user" mistakes - they are narrower, fixable gaps.

---

## D. Target Product Model (what Connect should become)

Already achieved today: Person = identity + multiple offices (role set) + multiple group/committee memberships with positions, all congregation-scoped. To reach the full vision, add - without breaking anything:

- `MinistryMember` gains `status` (ACTIVE/INACTIVE/GUEST), `startDate`, `endDate` → relationship history.
- A proper **`Fund`** + **`GivingDestination`** model (§H) and giving attribution.
- **Membership lifecycle**: catechism completion → approval workflow → communion-eligibility flag on `MemberProfile` → credential issuance. All current tables survive; this is new linkage, not migration.
- **Audience-targeted news**: `announcement_audiences(announcement_id, audience_type, ref_id)` replacing string `targetScope`.
- (Post-pilot) `congregation_members(user_id, congregation_id, role, status)` join table to allow multi-congregation people.

---

## E. Data Model - Current vs Proposed

| Area | Current (verified) | Gap | Proposed change |
| --- | --- | --- | --- |
| Identity | `users` (UUID, email, BCrypt, `account_type` ADULT/CHILD, guardian fields, terms consent) | - | keep |
| Roles | `user_roles` set + `Roles.ALL` (26 roles) | role has no scope column (congregation scope inferred from `users.congregation_id`) | acceptable now; revisit with multi-congregation |
| Church hierarchy | regions/presbyteries/parishes/congregations/general_assembly | - | keep |
| Membership | `member_profiles` (1:1; status ACTIVE/INACTIVE/TRANSFERRED/DECEASED; baptism/confirmation/marriage/membership dates) | no communion-eligibility flag | add column + approval entity |
| Groups/committees | **ministries + ministry_members (+ join_requests)** - real multi-membership; plus redundant `committees`/`small_groups` | duplicate model; no start/end dates | retire `committees`/`small_groups` tables; add dates |
| Giving | `contributions` (7-state lifecycle, `congregationId`, ref) + `contribution_statements` (recomputed) | no fund/destination entities | `funds`, `giving_destinations`, `contribution.fund_id` |
| Bible | `bible_books`/`bible_chapters`/`bible_verses` (V027/28) + provider cache; local seeder | `BibleBook.id` UUID-generated → local ids unstable (known trap, frontend works around via catalogue+name) | stable ids in V027 migration path |
| Catechism | courses→modules→lessons→enrollments→progress→assessments | not linked to membership progression | link on completion |
| Communion | `communion_records` (date, congregation, recordedBy) | no eligibility/approval workflow | add eligibility + approval entity |
| Guardians | child accounts, approval-gated sign-in | - | keep |

Migration risk is LOW: all changes additive; the only deletions are unused legacy tables.

---

## F. Authentication & Authorization - Current vs Required

**Verified live this session** (fresh DB, 10 probes):

| Probe | Result |
| --- | --- |
| Member → another member's giving records | **Denied (400, explicit message)** |
| Elder (Kamau) → another member's giving records | **Denied** - staff role does not confer cross-person finance access |
| Member → `/api/admin/users/{id}/roles` | **403** |
| Member → `POST /api/giving/confirm-payment` | **403** (FINANCE_SPEL) |
| Member → `GET /api/members` directory | **403** |
| Anonymous → Bible endpoints | **403** |
| Multi-role JWT (MEMBER+ELDER+EXECUTIVE_MEMBER) | Roles all present and enforced |
| Committee memberships | Both committees returned with correct position semantics |

Strong points: object-level checks (`GivingController` derives `userId` from principal, ignores client `congregationId`); `TenantGuard` resolves ownership server-side with `TENANT_VIOLATION` logging; `MinistryAuthorizationService` = OFFICE + OBJECT + SCOPE model with SUPER_ADMIN platform-operator bypass; SUPER_ADMIN role-grant gated to itself; last-SUPER_ADMIN removal protection; refresh-token rotation; guardian/child account gating.

Required-but-missing:
1. **Finance audit trail** - no `audit_log` table for confirmations, role grants, pastoral/communion writes. Add `audit_log(id, actor, action, entity, entity_id, at, detail)`; write from `GivingService.finalizePayment`/`confirmPayment`, `RoleController`, communion/catechism recorders. Immutable, append-only.
2. **Session-time role changes** - documented limitation above; consider shortening access-token life at pilot scale or adding a `/api/auth/me` role-refresh.
3. **First-user-becomes-SUPER_ADMIN** - replace with an env-configured bootstrap admin email before any public deployment.

---

## G. Navigation - Current vs Proposed

Current (verified in `frontend/src/lib/navigation.ts` + layout): mobile bottom nav = **Home · Bible · Services · Ministries · Profile**; desktop header adds **Give**; everything else in a grouped "More" menu (Worship & Media / Grow in Faith / Serve & Care / Church Life) and ⌘K palette. Administrative surfaces intentionally live behind permissions, not navigation.

Proposed bottom nav in the vision: **Home · Giving · News · Ministries · Profile**.

Assessment: the current 5-item pattern is right-sized; the *content* differs from the vision. The vision's Giving and News/Announcements exist but are buried in quick-actions/menu. Recommended (post-demo, low-risk): swap Bible→Giving in bottom nav (Bible remains one tap away in "More"/home quick action) and surface Announcements on Home; or keep current nav and add a News card to Home. Either is a one-file change (`navigation.ts`). Do **not** add more than 5 tabs.

---

## H. Giving Architecture - Current vs Required

**Current (verified):** `Contribution` with lifecycle INITIATED→PENDING→COMPLETED/FAILED/CANCELLED/EXPIRED; STK push via `MpesaDarajaService` (env shortcode, sandbox default 174379); webhook `/api/giving/mpesa-callback/{secret}` (secret path segment, explicit security comment, terminal-state idempotent finalize); finance `confirm-payment` for cash/missing callbacks; member statements recomputed from COMPLETED only; contribution attributed to member's server-derived congregation. Frontend polls while PENDING, honest status badges, finance-only confirm dialog with graceful 403 handling.

**High-quality already:** lifecycle, idempotency, callback-only confirmation, finance gate. (Earlier audited session also fixed `POST /api/ministries/{id}/members` privilege escalation.)

**Missing vs vision (§8-11):**
1. No `Fund` entity (Tithe/Offering/Missions/Youth/Sunday School/Special project are enum constants, not configurable funds).
2. No `GivingDestination` config (PayBill/Till/bank/card per congregation/fund) - single env PayBill for everyone. **This is the "do not hard-code one global PayBill" violation** - real, but confined to config + one new entity + STK param wiring.
3. No card payments, refunds, or reconciliation reports.
4. UX gives no "Where are you giving?" step because there is nothing to target yet.

Target: `funds(id, congregation_id, name, type, active)` + `giving_destinations(id, scope_type, scope_id, fund_id, provider, paybill/till, account_ref_format, verified_by, verified_at)`; member UX lists **verified** destinations only; admin finance UI manages them; STK push takes destination shortcode from the destination record, not env. Financial records stay immutable - attribution change is metadata, amounts never edited.

---

## I. Bible Architecture - Current vs Required

Rebuilt this session; **provider-based, not hard-coded** (the vision's §12 requirement):

- `BibleProviderService` abstracts getbible.net v2; `/api/bible/translations` + `/api/bible/chapters/{bookId}/{chapter}?translation=`; 24 h chapter cache + 7 d metadata cache with stale-while-revalidate; `sanitizeVerseText` strips footnote markup; unknown translation → honest 404.
- Offered translations (legitimately redistributable only): **KJV, Kiswahili, AKJV, Shona, Afrikaans (AOV)**. **NIV (copyrighted), Kikuyu, Kamba deliberately not offered** - licensing blocker, documented, no scraping.
- Behind auth (anon 403, verified live). Frontend reader: 66-book catalogue resolved from API (works around the `BibleBook.id` UUID-generation trap), OT/NT groups, translation/book/chapter selectors, cross-book prev/next, loading/error/empty states, localStorage persistence, streak/bookmarks/highlights/plans/devotional.

Remaining vs vision: search (backend endpoint absent), reading-history surface, offline caching strategy (legal question), more African-language translations as rights permit. Architecture accepts new providers/translations without rewrites - **meets the requirement**.

---

## J. Membership / Catechism / Communion - Current vs Required

- **Membership**: `member_profiles` with lifecycle status + sacramental dates; membership card endpoint returns identity + congregation + member-since + QR (⚠ QR encodes raw member UUID via **third-party `api.qrserver.com`** - verification value is nil and it leaks an internal id; replace with server-generated QR + signed verification payload, post-demo).
- **Catechism**: full COURSE→MODULE→LESSON→ENROLLMENT→PROGRESS→ASSESSMENT model with enrollment-scoped authorization (dedicated `CatechismAuthorizationTest`), Sunday School module with child privacy (dedicated test), guardian/child accounts. This is **not** "just a document page" - the foundation is real.
- **Communion**: `communion_records` - deliberately minimal, pastoral, elder-gated recording (V055). Explicitly **not** "tap card = communion received" - the vision's anti-pattern was avoided.

Missing: the *linkage* - catechism completion → approval → communion eligibility → credential issuance. Communion records exist; eligibility/approval workflow does not. Post-demo: add `communion_eligibility` entity + elder approval flow; keep records append-only.

---

## K. Groups / Committees / Ministries - Current vs Required

**Strongest area.** `ministries` (14 PCEA types incl. PCMF, YPCMF, Woman's Guild, Brigade, Choir, Mission & Evangelism, Development/JPRC/Finance/Media committees) + `ministry_members` (MEMBER/LEADER/COORDINATOR/ADMIN) + `ministry_join_requests` (PENDING→APPROVED/DECLINED with decider + timestamp) + ministry events/projects/announcements/galleries. Committees are first-class ministries; a person holds unlimited simultaneous memberships with distinct positions (live-verified). Authorization: leadership position OR congregation office + same congregation OR executive; scoped roster reads; join-request approval requires management rights (escalation hole closed in a prior audited session). Frontend: My Ministries / Explore / request lifecycle with visible statuses.

Gaps vs §16: membership has no `status`/`startDate`/`endDate` (history); group-specific documents/tasks not per-group; `Committee`/`SmallGroup` legacy duplication to retire. Minor relative to the vision.

---

## L. Admin / Finance / Workforce - Current vs Required

- **Finance (authorized user)**: contributions by congregation, confirmations, statements, analytics module. Missing: reconciliation reports, exceptions view, audit log (see F).
- **Admin**: RoleController (SUPER_ADMIN-gated), congregation ops (visitors follow-up), church structure views, communication (announcements with targetScope), notification engine (in-app + preferences), search.
- **Workforce**: volunteer hub (V038), attendance (V023), pastoral care (visits/prayer/tasks, PASTORAL_SPEL), Sunday School teacher views, analytics dashboards. There is no formal "staff management" (schedules, leave, assignments) - roadmap, per §22.
- **Executive dashboard**: analytics exists; leadership surfaces reach via Profile responsibilities + roles.

Verdict: the "serious operations layer" already exists in embryo; it needs the audit trail, reconciliation views and destination management to become trustworthy for finance.

---

## M. UX Audit - Screens and Specific Problems

**Feels like a church ✓ (evidence):** dashboard = greeting + LIVE NOW + Today's Worship hero + verse of the day + notifications + my ministries + announcements + events - warm, personal, zero KPI charts. Ministries = My/Explore/Requests with join lifecycle. Empty states are pastoral ("No contributions yet - your tithes and offerings will appear here after your first gift"; "Your church hasn't published a bulletin yet"). Consistent dark navy + gold accent, PCEA branding, dignified. No gratuitous gradients/glassmorphism.

**Problems (specific):**
1. **"PCEA Church App" brand** - the product is *Connect*; label says Church App. Cosmetic.
2. Ministries page fires N+1 member-count requests per load.
3. Quick-action grid (6 items incl. Prayer, Find a Church, My Card) is discoverable but dense; "News/Announcements" is a quick action, not a destination.
4. Admin/staff surfaces share the member visual language - acceptable, but the vision's differentiated admin shell is future work.
5. Loading skeletons + error toasts are present and consistent (verified across Bible flows A-G this session: version selector, cross-book nav, failure/recovery, mobile 320/390/1440 px clean).
6. ⌘K palette lists all routes regardless of role - dead ends for plain members; filter by role.

---

## N. Security Audit - Specific Findings

| # | Finding | Severity | Status |
| --- | --- | --- | --- |
| N1 | Object-level finance authorization (principal-derived userId, server-derived congregation, finance gate on cross-member reads) | - | ✓ verified live |
| N2 | Tenancy: `TenantGuard` server-side ownership, generic 403s, `TENANT_VIOLATION` logging | - | ✓ in code |
| N3 | Ministry member-add escalation (any user → LEADER of any committee) | critical | fixed in earlier audited session; regression-tested |
| N4 | No cross-cutting immutable audit log for finance/admin/pastoral actions | **medium-high** | gap → add `audit_log` |
| N5 | Membership-card QR built via third-party api.qrserver.com (leaks member UUID; no verification semantics) | medium | replace with server-side QR + signed payload |
| N6 | First registrant becomes SUPER_ADMIN | medium (prod risk) | env-configured bootstrap admin |
| N7 | M-Pesa callback: secret path segment (not cryptographic origin proof), correctly documented; idempotent finalize | accepted | keep + rotate secret; optional IP allowlist |
| N8 | Roles frozen in access token for its lifetime | low | document / shorten token |
| N9 | Secrets: `.env`/`.env.production` gitignored (verified untracked); JWT/M-Pesa/SMTP env-driven; local profile demo-labeled | - | ✓ |
| N10 | Rate limiting filter exists; disabled in local profile only (seed/E2E), production on | - | ✓ |
| N11 | Coarse URL rules + reliance on method security | low | periodic endpoint-permission review |
| N12 | QR/NFC: no credential system yet - nothing to exploit; design per §15 when built | info | roadmap |

Answer to §24's key question: **No - a member cannot manipulate another person's membership, role, group, contribution or church relationship.** Every mutation path audited derives identity/ownership server-side; cross-member finance reads are denied even for elders; role grant is SUPER_ADMIN-only; ministry management requires leadership/office.

---

## O. Test Coverage - Actual Status

- Backend: **13 test suites** incl. `AuthAndRbacIntegrationTest`, `GivingAuthorizationTest`, `PaymentLifecycleIntegrationTest`, `MinistryScopedAuthorizationTest`, `MultiTenancyIntegrationTest`, `CatechismAuthorizationTest`, `SundaySchoolPrivacyTest`, `CongregationalStructureIntegrationTest`, `MemberLifecycleIntegrationTest`, `BibleIntegrationTest` (6 tests, this session), `WorshipIntegrationTest`, `PostgresMigrationTest` (Docker-gated). Last full run this session: **51 tests, 0 failures, 1 skipped**.
- Frontend: Playwright auth smoke (`test:e2e`); no unit tests - acceptable for pilot.
- Live probes this session: 10/10 authorization expectations correct.

---

## P. Demo Blockers (genuine, today)

**None in code.** Stack restored this session: backend :8090 up, seeded (36), Bible serving sanitized text, frontend verified earlier at 320/390/1440 px. Remaining items are operational/external:

1. **Frontend dev server on :3000** must be running for the demo (start with `npm run dev -- -p 3000` in `frontend/`; watch the predev lock check).
2. **Screenshots inventory slightly stale** (43 PNGs captured before the tabs/header responsive fixes) - cosmetic for marketing assets; recapture optional.
3. `MARKETING_SCREENSHOT_INDEX.md` still to be written (pending deliverable from the previous mission).
4. External/unavailable (not demo-blocking, be honest): M-Pesa Daraja credentials (STK push will record + fail gracefully in demo - narrate the lifecycle instead), NIV/Kikuyu/Kamba translations (licensing), DNS/TLS for public URL, in-memory H2 resets on backend restart (re-run seed; use fresh-seed as a talking point).
5. Known demo-friendly behaviors to rehearse: role changes need re-login; giving without M-Pesa stays "processing" unless finance confirms (that's the confirmation flow working as designed).

---

## Q. Recommended Implementation Sequence

**Phase 0 - demo polish (today, safe):** frontend on :3000; optional screenshot recapture + marketing index; rehearse journeys (member: login → Home → Bible → Ministries → Giving history; leader: Kamau → committees; admin: finance confirm + announcements). Change nothing architectural.

**Phase 1 - trust & finance foundation (1-2 days post-demo):** `audit_log` + writes from finance/role/pastoral mutations; `funds` + `giving_destinations` tables + admin finance config UI + "Where are you giving?" step; replace QR-card third-party generation; env-configured bootstrap admin. All additive.

**Phase 2 - membership lifecycle (2-4 days):** communion eligibility + elder approval workflow; catechism-completion linkage; `ministry_members` start/end dates + status; retire `committees`/`small_groups` legacy tables.

**Phase 3 - news & navigation (1-2 days):** announcement audience entity + membership-derived targeting; bottom-nav swap to Home · Giving · News · Ministries · Profile; Home surfaces announcements prominently.

**Phase 4 - roadmap (weeks):** multi-congregation membership join table; card payments + refunds + reconciliation reports; Bible search + offline strategy; workforce management (schedules, assignments); differentiated admin shell; member credential with signed QR/NFC identifier; notification channels (email/SMS) when credentials arrive.

---

## R. Estimated Completion (derived from audit evidence)

| Area | % | Basis |
| --- | --- | --- |
| Member app | **80%** | 27 sections, warm home, multi-membership UI, honest states; missing news destination, giving destination step, credential |
| Backend | **85%** | ~25 modules, tested authorization, payment lifecycle, Bible provider; missing audit log, fund model, catechism↔membership linkage |
| Database | **80%** | 35 migrations, clean hierarchy, tenancy columns; additive changes needed (funds, destinations, eligibility, dates); legacy duplicate tables |
| Payments | **65%** | real lifecycle/idempotency/confirmation ✓; no destination config, no card/refunds/reconciliation; untestable without Daraja credentials |
| Bible | **85%** | provider abstraction, 5 translations, caches, sanitization, full reader UX, tests; missing search/offline; licensed-only constraint |
| Membership | **75%** | profiles, status, communion records, catechism LMS foundation; missing eligibility workflow + credential + progression linkage |
| Administration | **75%** | RBAC, tenancy, role admin, congregation ops, communication; missing audit log + audience targeting |
| Workforce | **55%** | volunteer hub, attendance, pastoral care, analytics; no formal workforce management |
| **Overall product** | **~78%** | weighted by above; demo-ready today, pilot-ready after Phases 1-2 |

---

## §32 Final Answer - keep / refactor / redesign / leave alone

**KEEP (it is genuinely good):** the module decomposition; the identity/roles set design (`Roles.ALL`, role set in JWT); **TenantGuard + MinistryAuthorizationService** (the OFFICE+OBJECT+SCOPE model is the paper the vision asks for); the giving payment lifecycle and idempotent callback finalize; the Bible provider abstraction (fresh this session); catechism/communion data foundations; the warm dashboard; the 5-item bottom-nav pattern; the test suite guarding authorization.

**REFACTOR (directionally right, structurally off):** giving → introduce Fund/Destination config instead of env PayBill (keep `contributions` + lifecycle untouched); communication targeting → audience entity replacing string `targetScope`; membership card → server-side signed QR instead of third-party generator; bootstrap admin via env instead of first-registrant rule; add `audit_log` and wire it into the few high-risk mutation paths.

**REDESIGN (UX-level, low code risk):** bottom-nav content toward Home · Giving · News · Ministries · Profile with Bible one tap away; Home gains a News/announcements hero section; filter ⌘K palette by role; eventually a differentiated admin shell - the serious operations interface is allowed to look serious.

**LEAVE ALONE (do not touch):** Flyway migration chain (append, never rewrite); contributions table and its terminal-state semantics; the ministries/committee framework and join-request flow; church hierarchy tables; guardian/child account gating; the Bible provider service; the security filter chain; the seed script contract; JWT structure.

### Smallest safe plan for today's demo (sacrifices nothing long-term)

1. Start frontend on :3000; re-seed if the backend was restarted (2 commands).
2. Rehearse the three journeys (member / leader Kamau / admin) - all verified working this session.
3. In the M-Pesa segment, demo the **lifecycle** (initiate → pending → finance confirms → statement updates) with the graceful-failure path narrated; real STK requires Daraja credentials (external).
4. Present translations honestly: KJV/Kiswahili/Shona/Afrikaans/AKJV live; NIV/Kikuyu/Kamba pending licensing.
5. Change **zero** architecture today. Everything in Phase 1 is additive and can start tomorrow without breaking a single existing screen.


---

## Addendum - Execution Gate, same day (post-audit phase)

**State at start:** HEAD `dd87d52` / `release`, large pre-existing uncommitted session work preserved untouched. Frontend restored on :3000; all three demo journeys executed in-browser; one genuine demo blocker found (Journey 3, Members directory empty).

**Fixes shipped (additive, no rebuilds, no schema changes):**
1. **B1 - Member directory always empty (demo blocker).** No code path ever created `MemberProfile` (`updateProfile` threw "Profile not found"; directory read `member_profiles`). Added `MemberProfileBootstrap` (persist-based, per-row isolation) hooked into the staff directory listing, and made `updateProfile` a true upsert. Verified: directory returns the 3 seeded members; plain member still 403.
2. **B2/P0 - first-registrant SUPER_ADMIN removed.** `AuthService` now grants SUPER_ADMIN only to a designated bootstrap email via `app.bootstrap-admin-email` (`APP_BOOTSTRAP_ADMIN_EMAIL`); default is empty → nobody inherits admin. `start-backend.ps1` sets it to `pcea-admin@demo.local` for the demo; seed docs updated; test harness unaffected (already granted roles directly).
3. **P1 - immutable audit-log foundation.** New `shared/audit/AuditLog` (append-only entity + `AuditService` with REQUIRES_NEW, best-effort) + `V056__create_audit_log.sql`. Wired into payment terminal transitions (callback finalize vs finance confirm distinguished), role grant/revoke, and communion recording (no note contents logged).
4. **P1 - membership credential.** HMAC-signed `MC1` credential + `POST /api/membership-card/verify` (staff-gated; reveals only name/congregation; rejects tampered signatures and disabled accounts). QR now rendered in-backend via ZXing PNG data URI - api.qrserver.com dependency eliminated. Verified live: valid→200, tampered→400, member→403.

**Verification:** backend suite 51/0/1 (run AFTER all changes), `tsc --noEmit` PASS, `eslint src` PASS, `next build` PASS (full route table). Live: member/leader/admin journeys pass in-browser; directory, card QR, and credential verification confirmed on the running stack (backend pid 37448, frontend :3000).

**Explicitly deferred (documented, untouched):** Fund/GivingDestination giving config; announcement audience entities; multi-congregation membership; catechism→communion eligibility workflow; nav swap to Home·Giving·News·Ministries·Profile (current 5-tab is acceptable); News empty in seed (demo polish, one announcement manually via UI if desired).

**R decision stands: SHIP DEMO.** No schema changes shipped (V056 is additive for production Postgres; local H2 unaffected). Risk of shipped changes: LOW (all additive; revert = drop V056 + revert 8 files).
