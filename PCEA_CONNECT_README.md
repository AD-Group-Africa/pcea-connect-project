# PCEA Connect / PCEA Church App

A digital platform for PCEA (Presbyterian Church of East Africa) congregations: one person, one account, many responsibilities - congregant first, leadership surfaces only where appointed.

---

## Architecture

| Layer | Stack | Location |
|---|---|---|
| Frontend | Next.js 16 (App Router), React 19, Tailwind, shadcn/ui | `frontend/` |
| Backend | Spring Boot (Kotlin), Spring Security + JWT | `src/main/kotlin/ke/pcea/connect/` |
| Database | PostgreSQL (prod) / H2 (local dev profile), Flyway migrations | `src/main/resources/db/migration/` |
| Android | WebView shell APK (`ke.pcea.connect.app`), configurable URL | `android-shell/` |
| Deployment | Docker Compose + nginx TLS termination | `docker-compose.prod.yml`, `docs/DEPLOYMENT_RUNBOOK.md` |

Backend modules: `identity`, `membership`, `congregation`, `church`, `ministries`, `events`, `communication`, `feed`, `media`, `livestream`, `giving`, `analytics`, `attendance`, `notifications`, `pastoralcare`, `volunteer`, `bible`, `catechism`, `sundayschool`, `communion`, `search`, `locator`, `worship`.

---

## Membership model

A person is **not** a single role. The system composes:

```
PERSON (User)
  ├─ CONGREGATION MEMBERSHIP   one home congregation (tenancy scope)
  ├─ OFFICE(S)                 zero or more, from the role registry
  ├─ COMMITTEE MEMBERSHIP(S)   via MinistryMember, per committee
  │     └─ POSITION            MEMBER | LEADER (Chairperson) | COORDINATOR (Secretary)
  └─ EXECUTIVE RESPONSIBILITY  EXECUTIVE_MEMBER office, separate from any other office
```

- **Person + congregation membership** - `User` carries a congregation FK; tenancy derives from it (`TenantGuard`), so every read/write is congregation-scoped.
- **Offices** - plain strings on the user (ElementCollection), managed through the SUPER_ADMIN role API (`/api/admin/users/{id}/roles`). Registry: `shared/security/Roles.kt`.
- **Committees** - modelled as `Ministry` of committee type (`DEVELOPMENT_COMMITTEE`, `JPRC_COMMITTEE`, `FINANCE_COMMITTEE`, `MEDIA_COMMITTEE`, `PCMF`, `YPCMF`, `WOMANS_GUILD`, `YOUTH_FELLOWSHIP`, `CHURCH_SCHOOL`, brigades, choir, mission…) plus `MinistryMember` rows carrying the position (LEADER = Chairperson, COORDINATOR = Secretary). Join requests, announcements, events and projects attach to the same entity.
- **Executive** - `EXECUTIVE_MEMBER` is its own office, never implied by another role.

These coexist freely: one account can be Member + Elder + Development Committee Chairperson + JPRC Member + Executive Member simultaneously.

---

## Office model

| Office | Gets |
|---|---|
| `MEMBER` | Congregant experience: Home, Bible, Services, Ministries, Give, events, profile, card, children |
| `ELDER`, `CLERK`, `PASTOR`, `MINISTER`, `SECRETARY` | + scoped congregation management: members, analytics, attendance, announcements, prayer & care, church structure, livestream, sermons, media |
| `EXECUTIVE_MEMBER` | Scoped executive reach (meetings/ministry management) within their own congregation only - never system-wide admin |
| `TREASURER` / `FINANCE_OFFICER` | Giving records and finance surfaces (`FINANCE_SPEL`) |
| `MEDIA_TEAM` | Livestream + sermon/media management (`MEDIA_SPEL`) |
| `ADMIN` / `SUPER_ADMIN` | Platform administration; only SUPER_ADMIN assigns roles |

**Office ≠ unlimited system administrator.** Office checks are scoped to the person's own congregation; the cross-congregation elder hole in ministry management was closed and is covered by `CongregationalStructureIntegrationTest`.

---

## Committees

Each committee supports: members, Chairperson (LEADER), Secretary (COORDINATOR), join requests (member request → leader approval), announcements, events, projects. Committee pages are tenant-scoped and show humanized positions.

## Executive

Represented solely by the `EXECUTIVE_MEMBER` office; a person can be member and executive at once, and the UI combines the surfaces.

---

## Permissions (RBAC)

- Backend enforcement via Spring Security SpEL (`STAFF_SPEL`, `FINANCE_SPEL`, `PASTORAL_SPEL`, `MEDIA_SPEL`, `STAFF_OR_CLERK_SPEL`), method security (`@PreAuthorize`) on auth-scoped endpoints, and service-level scoped checks (`MinistryAuthorizationService` with tenancy).
- **Frontend visibility is not security** - hiding a page is UX only; every endpoint independently enforces authorization, verified in `CongregationalStructureIntegrationTest` (member/elder/executive/chair + tenant isolation) plus module suites.
- Child accounts: guardian creates → child sign-in blocked with guidance until guardian approves; `@PreAuthorize("isAuthenticated()")` on child endpoints (unauthenticated → 403, not 500).

## Navigation

Generated from the user's actual responsibilities - a plain congregant sees the congregant-first nav (Home, Bible, Services, Ministries, Give) plus their own content; leadership tools appear under Profile → Leadership tools only for the offices that need them. Direct URL access to an unauthorized page still fails server-side. No "Back to Dashboard" workaround; the Command-K palette and "More" menu respect the same model.

---

## Deployment

Public target: `https://pcea-connect.com` (Hetzner, Docker Compose). Full step-by-step: **`docs/DEPLOYMENT_RUNBOOK.md`** (DNS → TLS bootstrap via `docker-compose.bootstrap.yml` → certbot webroot → switch to TLS config → renewal). Requires DNS pointing at the host before the HTTPS gate can run.

---

## Testing

- Backend: `./gradlew test` (35 tests; Postgres integration suite Docker-gated with `-Dpostgres.tests=true`)
- Frontend: `npx tsc --noEmit`, `npx eslint .`, `npm run build`
- E2E: `npx playwright test` (`frontend/e2e/auth-smoke.spec.ts` - register → login → dashboard → Command-K palette)
- Multi-role authorization: `src/test/kotlin/ke/pcea/connect/CongregationalStructureIntegrationTest.kt`

Reproducible demo data (idempotent): `node frontend/scripts/seed-demo.mjs` - creates the congregation, committees (Development, JPRC, Finance, Media, PCMF, YPCMF, Youth), events, and the combined-responsibility demo user.

---

## Demo accounts (seeded, local only)

| Account | Email | Password | Responsibilities |
|---|---|---|--- |
| Admin | `pcea-admin@demo.local` | `PceaDemo!2026` | SUPER_ADMIN |
| Member | `grace.wanjiku@demo.local` | `MemberDemo!2026` | MEMBER |
| Multi-role | `joseph.kamau@demo.local` | `KamauDemo!2026` | MEMBER + ELDER + EXECUTIVE_MEMBER + Development Committee Chairperson + JPRC Member |

## Known limitations

- **Livestream** is honest-empty until a real embed URL is configured (`SEED_LIVESTREAM_EMBED`).
- **Public deployment** is blocked externally: DNS for `pcea-connect.com` must be configured first.
- **Android install/launch smoke** was statically verified (signed APK, production URL embedded, no localhost strings); on-emulator smoke remains blocked by local disk space on the dev machine.
- Committee meetings/minutes beyond events, announcements and projects are not modelled as separate entities.
- Local dev runs H2; production uses PostgreSQL. Docker-gated Postgres tests cover migration parity.
