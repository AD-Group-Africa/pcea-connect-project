# PCEA — Delivery Report

**Date:** 4 November 2026
**Scope:** PCEA rebranding, consolidation and demonstration build
**Status:** Delivered — working demonstration, one canonical project

---

## 1. Canonical project

**Path:** `C:\Users\thrillerpark\Desktop\pcea-connect-git`

**Why this directory was selected**

| Criterion | `Desktop\pcea-connect-git` | `Desktop\Flagship Projects\pcea-connect` |
| --- | --- | --- |
| Git repository | Yes — branch `release`, HEAD `1a0b7c6`, remote `AD-Group-Africa/pcea-connect-project` | **No** |
| Source files | Full monorepo (Kotlin/Spring backend, Next.js frontend, Android shell, nginx, docs) | **2 files** (Gradle wrapper JAR + `.freebuff/project-id`) |
| Features | 22 backend domain modules, 40+ frontend routes, migrations to `V051` | None |
| Uncommitted work | 136 entries (98 modified, 30+ untracked) — preserved | None |
| Buildable | Yes | No |

The Flagship folder is an abandoned Gradle-wrapper stub, not a project. Nothing was copied from it because it contains no work. It was **not deleted**, and no backup was required since nothing was removed.

`Desktop\Flagship Projects\pcea-works` is a separate sibling product with its own Git history. It was inspected only to understand the PCEA Works boundary and was **not modified, migrated or merged**.

---

## 2. Consolidation record

- The existing backend, schema, migrations, dependencies and API endpoints were **not changed**.
- Existing uncommitted work was left in place. Nothing was staged, committed or pushed.
- Four legacy dashboard route folders that collided with the new member routes (`giving`, `profile`, `ministries`, `works`) and the old marketing `app/page.tsx` were **moved — not deleted —** to `archive/legacy-dashboard/`, where the original implementations remain recoverable.
- Legacy URLs that changed are redirected in `frontend/next.config.ts` (`/dashboard`, `/livestream`, `/locator`, `/membership-card`, `/sermons`).
- No environment file, database, asset or migration was removed or replaced.

---

## 3. Technology (preserved)

- **Frontend:** Next.js 16.2.10 (App Router, Turbopack), React 19, Tailwind CSS 4, TypeScript, Radix/shadcn primitives, lucide icons, sonner.
- **Backend:** Kotlin / Spring Boot monorepo, unchanged.
- **Added dependency:** `qrcode` (+ `@types/qrcode`) for the smart-card verification QR. No framework or architecture change.

---

## 4. Design system

Built around the supplied PCEA crest:

- **Colour tokens** (light, warm, institutional): ivory paper `#FBF8F1`, royal blue `#1B2E8C`, deep navy ink `#0B1733`, flame red `#D0202A`, restrained gold `#E8B71B`.
- **Typography:** Source Serif 4 for display headings, Plus Jakarta Sans for interface text.
- **Components:** buttons, cards, pills, status indicators, integration-state markers, demo/verified tags, dialogs, drawers, tabs, toggles, empty states, form fields with inline validation.
- **Crest:** hand-authored vector redraw (flame, white-rimmed shield, dove, cross, PCEA lettering, FAITH · LOVE · HOPE plinth with open Bible) at `frontend/src/components/brand/pcea-crest.tsx` and `frontend/public/pcea-crest.svg` (favicon + manifest).
- Responsive shell: desktop header, mobile five-item tab bar, safe-area padding, skip link, focus rings.

> Note: no official crest bitmap existed on disk. The mark is a faithful vector reconstruction from the two supplied references. Replace with the Church's master artwork when supplied.

---

## 5. Implemented experience

Five member destinations, identical on desktop and mobile: **Home · Explore · Live · Giving · Profile**.

| Area | Delivered |
| --- | --- |
| **Home** | Personalised greeting, home parish, next service, quick actions, role-scoped workspace, announcements, event diary, featured sermon, fellowship spotlights, giving snapshot, notifications drawer |
| **Explore** | Search across church/parish/town/fellowship, county filters, livestream filter, geolocation "Near me" with distance sort and permission-denied handling, 8-church sample directory, empty state |
| **Church profile** | Hero, service times, leadership (only where published), organisations, events, contact links, Maps link, accessibility, membership request journey with validation and explicit "request ≠ membership" copy |
| **Live** | Broadcast area with configurable provider (`NEXT_PUBLIC_STREAM_URL`), honest "no live signal" state, schedule, provider-readiness notes, sermon library, sermon detail with notes and related sermons |
| **Giving** | Amount presets + custom, five categories incl. approved appeal reference, church selector, M-Pesa readiness, disabled card method, phone validation, reference generation, pending-only status, acknowledgement download, recent giving |
| **Profile** | Editable details, verified-vs-account distinction, fellowship memberships, role access matrix, membership record and linking request, giving history table, notification/privacy settings, 2FA placeholder, data export, sign out |
| **Smart card** | Premium royal-blue card, flip-to-verify face, real scannable QR carrying an opaque reference (no phone/ID/financial data), NFC reserved state, affiliation list, event check-in simulation, readiness matrix |
| **Ministries** | Reusable module with 9 organisations; configurable colour, pattern, description, membership, leadership roles, events, announcements, contact; PCMF (maroon) and Women's Guild (blue/white) fully built; Ikobi ria gai initiative with pledges and progress |
| **PCEA Works** | Integration boundary page: shared identity, navigation, profile, permissions, API boundary; all Works capabilities clearly marked planned |
| **Auth** | Rebranded split-screen login/register with validation, preserved `/api/auth/*` calls, Google + phone-OTP marked "Prepared", password recovery links, demo fallback when the identity service is unreachable |

### Roles

Eight roles with scope: Visitor, Member, Elder, Deacon, Minister, Church Administrator, Finance Officer, Ministry Leader. A visible **demo role switcher** changes the Home workspace and Profile access matrix. It is presentation state only: when a valid backend JWT exists the switcher is disabled and roles come from the token. It is not a production escalation path.

---

## 6. Data provenance and demonstration honesty

- Churches, services, people and giving records are **sample data**, labelled in the UI ("Demonstration data", "Demo session", "Sample parish record").
- `verification` fields distinguish verified from sample records in the data model.
- No invented leadership appointments: roles are shown without fabricated names, with an explicit "subject to church approval / demonstration placeholder" notice.
- No real financial settlement: submissions create **pending** records only; receipts are labelled demonstration acknowledgements.
- No live broadcast is claimed: the player shows a truthful unconfigured state.
- NFC is **reserved, not implemented**.

---

## 7. Verification performed

| Check | Result |
| --- | --- |
| `npm run build` (production) | **Passed** — compiled and type-checked; 53 routes emitted; `.next/BUILD_ID` written |
| `npx tsc --noEmit` | **Passed**, no errors |
| Route sweep (24 URLs incl. redirects) | **All HTTP 200** |
| Public ngrok URL returns app | **200** |
| Browser console on key routes | No errors; only HMR/React DevTools notices |
| Horizontal overflow | None at 1440px and 634px |
| Mobile layout (390px) | Header, tab bar, cards, card flip verified |
| Giving submit | Passed — creates pending reference, "Awaiting confirmation" |
| Membership request | Passed — validation, success state, button state persists |
| Ikobi pledge | Passed — quantity validation, session pledge list |
| Smart card QR + flip | Passed — QR renders, verification face flips |
| Role switching | Passed — Finance Officer + Ministry Leader change UI |
| Responsive screenshots | `frontend/screenshots/delivery/` (1440px and 390px) |

---

## 8. Running the application

```bash
# Frontend (already running)
cd frontend
npm run dev            # http://localhost:3000

# Production check
npm run build && npm start
```

**Local URL:** http://localhost:3000
**Public demonstration URL:** https://astylar-kory-uncontrived.ngrok-free.dev
**Tunnel:** `ngrok http 3000` (binary at `%LOCALAPPDATA%\ngrok\ngrok.exe`, existing authtoken)
**Intended backend port:** 8080 (Spring Boot) — not running for this demonstration.

The tunnel exposes port 3000 only. No database, admin console or backend port is public. Client bundles contain no secrets: only `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_STREAM_URL`, `NEXT_PUBLIC_STREAM_PROVIDER`.

---

## 9. Known limitations

1. **Backend not running.** Docker Desktop's daemon is unavailable, so PostgreSQL and the Spring Boot API were not started. Authentication, database-backed records and M-Pesa callbacks were therefore **not exercised end to end**; the app runs a labelled demonstration session instead.
2. **Demo data** for churches, service times, contacts, people, giving and ministries. All marked in the UI.
3. **No real live stream.** Provider integration point is prepared; no credentials configured.
4. **No real payments.** Daraja credentials absent; card acquiring disabled.
5. **Google and phone OTP** are visually "Prepared", not functional.
6. **NFC** not implemented; identifier field reserved.
7. **Legacy authenticated modules** (Bible, catechism, communion, Sunday School, analytics, attendance, members, settings) remain in the codebase and reachable by URL but are outside the new navigation and still use the previous dark styling.
8. **Ngrok free URL is ephemeral** — it changes if the tunnel restarts.
9. **Crest is a vector reconstruction**, not the Church's master artwork file.
10. **Backend tests not run** (no database/daemon); backend code was not modified.
11. **No commits or pushes** were made, per change control.

---

## 10. Production blockers

- Hosted PostgreSQL + backend deployment, secrets management and backups.
- Verified church registry data (names, service times, contacts, leadership publication consent).
- Approved Daraja shortcode/passkey and signed callback endpoint.
- SMS (OTP) and Google OAuth credentials.
- Media rights and safeguarding review before any video library launch.
- Data-protection review for member and child records; retention policy.
- Physical card programme and NFC reader certification before any NFC claim.

---

## 11. Recommended next work

1. Start the backend against a local PostgreSQL instance and replace the demo session with real JWT flows; verify membership linking and giving callbacks.
2. Replace sample directory data with the Church registry import, including verification states.
3. Wire the M-Pesa sandbox with a signed callback and reconciliation screen for the finance role.
4. Restyle or retire the remaining legacy authenticated modules.
5. Add automated Playwright coverage for the five member journeys.

---

## 12. Change control statement

No changes were staged, committed or pushed. No production deployment occurred. No database was mutated. No environment file was replaced. The only filesystem removals were temporary screenshots created during this sprint; source files that were replaced on routes were archived under `archive/legacy-dashboard/`.
