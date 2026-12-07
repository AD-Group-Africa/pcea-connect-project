# PCEA Connect: UI/UX and Production Readiness Change Log

Date: 7 December 2026
Scope: frontend UI/UX, responsiveness, dark mode, live data on the member screens, deployment fixes.
Base: the project zip as received (commit `b5b8680` plus its uncommitted working tree).

Every change below lists what it looked like before, what it looks like now, and why the decision was made.
Screenshots are in the review pack (`pcea-ui-review/`).

---

## Summary

| Area | Before | After |
|---|---|---|
| Visual design | Two designs in one app: new ivory pages and about 30 old dark pages | One ivory design across all pages |
| Readability | Old pages had white text on an ivory background (titles invisible) | All text uses theme colours with proper contrast |
| Navigation | Two different headers and two different bottom bars | One header, one bottom bar, one "All sections" menu |
| Dark mode | Not available | Full dark theme with a colour bleed transition |
| Member data | New screens always showed the sample member "Grace Wanjiku" | Signed-in members see their own data from the API |
| Leadership tools | Shown or hidden inconsistently | Shown only to people whose office allows them |
| Tablet layout | Header 95px wider than the screen at 768px | Fits at every width from 375px to 1440px |
| Deployment | Docker build could not run (missing `gradlew`) and copied secrets into images | Build script restored, secrets and bulk files excluded |

Verification: TypeScript clean, ESLint clean, production build passes (49 routes), 204 automated page checks pass, backend migrations verified on PostgreSQL 16.

---

## 1. One design system across the app

**Before.** The app had two layouts. The newer pages (Home, Explore, Live, Giving, Profile, Ministries, Smart Card) used an ivory and royal blue design. The older pages (Bible, Services, Events, Worship, Communion, Sunday School, Catechism, Settings, Notifications and others) used a dark navy header branded "PCEA Church App", their own menu and their own bottom bar. Their text was coloured white for a dark background, but the page background had since been changed to ivory, so page titles and labels were invisible.

**After.** All pages use the same shell: the PCEA header, the five tabs (Home, Explore, Live, Giving, Profile), the footer and the phone bottom bar. The old dark colour classes were mapped to the theme colours (for example `text-white` to `text-foreground`, `text-gray-400` to `text-muted-foreground`, `border-white/10` to `border-border`). White text was kept where it sits on a solid coloured surface, such as red "Live" buttons and the ministry colour banners.

**Why.**
- The ivory design is the newest work in the project (files dated 4 November 2026, against September for the dark pages).
- It is the palette documented in `docs/PCEA_DELIVERY_REPORT.md`: ivory `#FBF8F1`, navy `#0B1733`, royal blue `#1B2E8C`, flame red `#D0202A`, gold `#E8B71B`.
- It matches the crest and the logo files.
- The pages already built in it were the most polished, so converting the old pages cost far less than redesigning everything.

**Files.** `app/(dashboard)/layout.tsx` (now wraps pages in `AppShell`), all `app/(dashboard)/**/page.tsx`, `components/ministry/ministry-components.tsx`, `components/command-palette.tsx`.

## 2. Serif headings on the old pages

**Before.** Old pages used bold sans serif titles (`text-3xl font-bold`). New pages used the serif display font.

**After.** Page and section headings on the old pages use `font-display` (Source Serif 4), semibold, tighter leading.

**Why.** The serif headings carry the institutional, church feel of the brand. Mixing two heading styles made the old pages look like a different product.

## 3. Theme colours as variables, and dark mode

**Before.** Brand colours (navy, royal, ivory, gold) were fixed hex values inside Tailwind's theme. Several classes used in the code (`bg-gold-soft`, `border-gold`, `text-gold`) were never defined, so they produced no style at all. There was no dark mode.

**After.**
- Every brand colour is a CSS variable (`--pcea-blue`, `--pcea-ivory`, and so on). The light values are unchanged.
- A `.dark` theme defines the night version: deep navy background, ivory text, a lighter royal blue that keeps contrast with white text, and the same gold and flame accents.
- The missing gold colours are now defined.
- A theme switch (moon and sun icon) sits in the header. The choice is saved per device (`pcea.theme`) and follows the phone's own setting on first visit.
- Toast messages and the browser bar colour follow the theme.

**Why.** Variables let one set of classes serve both themes, so no page needs a second copy of its styles. Defining the missing gold colours fixed a silent styling bug.

**Files.** `app/globals.css`, `app/layout.tsx`, `components/theme/theme-provider.tsx`, `components/theme/theme-toggle.tsx`.

## 4. Colour bleed transition between themes

**Before.** No theme switch.

**After.** When the theme changes, the new colours spread out from the toggle button in a growing circle until they cover the screen (about 0.65 seconds). It uses the browser View Transitions API. Browsers without that API, and people who have "reduce motion" turned on, get an instant switch.

**Why.** Requested by the project. Building it on the View Transitions API needs no extra library. The reduced motion fallback keeps it accessible.

## 5. The membership card stays light in dark mode

**Before.** Not applicable (no dark mode).

**After.** The back of the smart card and its QR code keep a white surface in dark mode (`.force-light` class).

**Why.** The card stands for a physical card, and a QR code on a dark background scans less reliably.

## 6. "All sections" menu

**Before.** The old dark header had a "More" dropdown and a mobile menu. The ivory header had no way to reach Bible, Services, Events, Communion, Sunday School and the other sections.

**After.** A grid button in the header opens "All sections": a bottom sheet on phones and a side panel on tablets and desktops. It lists every section in four groups, has a search shortcut (Ctrl K), a Settings link and Sign out.

**Why.** The five main tabs stay simple, as the product docs require, while every other feature is one tap away from any page.

**Files.** `components/pcea/more-menu.tsx`, `components/pcea/app-shell.tsx`.

## 7. Leadership tools only for leaders

**Before.** Administrative pages (member directory, attendance, analytics, communion register and scanner, Sunday School teaching) had no clear entry point, and the search palette listed every page to everyone, which led plain members to "access denied" dead ends.

**After.** A "Leadership tools" group appears in the menu and the search palette only for people whose office allows it. The office lists mirror the backend rules in `Roles.kt` (`STAFF_SPEL`, `PASTORAL_SPEL`). In demo mode the role switcher drives the same rule.

**Why.** It removes dead ends for members and gives leaders a direct route to their tools. The server still enforces every permission; this only controls what is shown.

**Files.** `lib/navigation.ts`, `components/command-palette.tsx`, `components/pcea/more-menu.tsx`.

## 8. Real member data on the new screens

**Before.** Home, Profile, Smart Card, the notification bell and the header always showed the sample member "Grace Wanjiku", sample announcements, sample events and a "Demonstration environment" strip, even for a member who had signed in with a real account.

**After.** When a valid login token is present, the app loads the member's real data from the API:

| Screen data | API endpoint |
|---|---|
| Name, email, phone, home church, signed credential and QR code | `GET /api/membership-card` |
| Offices and role | `GET /api/auth/me/responsibilities` |
| Fellowships | `GET /api/ministries/me` |
| Giving history | `GET /api/giving/contributions/{userId}` |
| Announcements | `GET /api/communication/announcements` |
| Events and the "Next service" panel | `GET /api/events` |
| Notifications (with mark read and mark all read) | `GET /api/notifications/me/inbox` |

For a signed-in member, the demonstration strip, the "Demo session" tags, the sample sermon and the sample statistics are hidden. Empty lists show a plain message instead of sample content. Without a login, the labelled demonstration mode works as before.

**Why.** The new screens could not go to production while they only showed sample data. Each request is independent, so one failing endpoint leaves that section empty instead of breaking the page.

**Files.** `lib/pcea/live.ts` (new), `lib/pcea/session.tsx`, `app/(member)/page.tsx`, `app/(member)/profile/page.tsx`, `app/(member)/smart-card/page.tsx`, `components/pcea/app-shell.tsx`.

## 9. Session refreshes on login and logout

**Before.** The session loaded once, when the app first opened. After signing in, the member screens kept showing the previous state until the page was reloaded.

**After.** Login and every sign out button announce the change (`notifyAuthChanged()`), and the session reloads at once. It also reacts when another browser tab signs in or out.

**Files.** `lib/pcea/session.tsx`, `app/(auth)/login/page.tsx`, `components/pcea/more-menu.tsx`, `app/(member)/profile/page.tsx`, `app/(dashboard)/settings/page.tsx`.

## 10. Responsive fixes

| Problem found | Fix |
|---|---|
| At 768px (tablet) the header was 95px wider than the screen on every page | The role label and avatar are hidden between 768px and 1024px (the Profile tab is still there). Verified at 640, 700, 768, 820, 900, 1024, 1100 and 1280px. |
| The notifications and role dropdowns (352px wide) could run off the left edge of a phone | On phones they open as a full width panel below the header |
| Bible tabs wrapped onto a broken second line on phones, and a fixed height then hid half of them | Two by two grid on phones, one row from tablet up |
| Tab rows on other pages could overflow on narrow screens | Tab lists scroll sideways when needed |

## 11. Cards, empty states and loading

**Before.** Old pages used heavy drop shadows (`shadow-lg`, `shadow-xl`) and red glow gradients. Empty states were a faded icon and grey text.

**After.** Cards use the same thin border and rounded corners as the ivory pages, with a blue border on hover. Empty states have an icon in a soft blue circle, a serif title and one line of guidance.

**Why.** The design brief in `globals.css` is "warm and matte, no SaaS gradients". One card style also makes the old and new pages feel like one product.

**Files.** `components/ui/card.tsx`, `components/empty-state.tsx`, `components/ui/tabs.tsx`, the old page files.

## 12. Bible page no longer loads forever

**Before.** If the Bible text provider could not be reached, the translation list came back empty and the page showed a loading skeleton forever.

**After.** It shows "Bible text is temporarily unavailable" with a Try again button.

**Why.** A user must always be told what is happening. This came up because this test environment blocks the provider; it will also happen on any real outage.

## 13. Deployment fixes

| Problem | Fix | Why it mattered |
|---|---|---|
| `Dockerfile` runs `./gradlew`, but only `gradlew.bat` (Windows) existed | Added the standard `gradlew` script for Gradle 8.5 | The backend image could not be built on Linux at all |
| No `.dockerignore` at the root or in `frontend/` | Added both | Without them every image build copied about 670 MB of `node_modules`, the `.git` history and the `.env` secret files into the image |

## 14. Readable dates and cleaner lists

**Before.** Old pages printed dates in the browser's raw format ("12/6/2026, 9:00:00 AM", which a Kenyan reader takes as 12 June) and showed the raw status "PUBLISHED" on every event.

**After.** Dates use the day month year order used in Kenya ("Sun 6 Dec 2026, 9:00 am"). The status badge only appears for staff, and only on drafts.

**Why.** US style dates are ambiguous in Kenya, and "PUBLISHED" is internal wording that means nothing to a member.

## 15. Larger tabs on phones

**Before.** Tab rows were 32px tall, and short tabs such as "All" were under 32px wide.

**After.** Tabs are 40px tall on phones (32px from tablet up) and at least 44px wide.

**Why.** Small targets are easy to miss with a thumb. The automated sweep flagged the Media page tab.

## 16. Smaller items

- Browser bar colour on phones follows the theme (ivory in light, navy in dark) instead of a fixed royal blue, so it matches the header.
- Header avatar shows the member's real initials.
- The notification panel says "You are all caught up" when empty and links to the full notifications page for signed-in members.
- The footer line "Demonstration build" is hidden for signed-in members.

## 17. Ministry initiative box readable in dark mode

**Before.** The "Community initiative" box on the PCMF and Women's Guild pages had a fixed pale background (`accentSoft`, for example `#FBEDEE`). In dark mode the text turns light, so the initiative title sat light on light and could not be read.

**After.** The box is tinted with 12% of the ministry colour mixed into the card colour (`color-mix`). It is a soft maroon or blue on ivory in light mode, and a deep maroon or blue on navy in dark mode.

**Why.** The text colour follows the theme, so the background has to follow it too. Mixing in the ministry colour keeps each ministry's identity in both themes. The earlier sweep checked layout and tap targets, not contrast, which is why this was found later by eye.

**Files.** `frontend/src/app/(member)/ministries/[slug]/page.tsx`

---

## Verification

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass |
| ESLint | Pass (one warning that existed before) |
| Production build (`next build`) | Pass, 49 routes |
| Automated page sweep: 34 pages x phone, tablet, desktop x light, dark (204 checks) | 204 of 204 pass: status 200, no script errors, no sideways overflow, no undersized tap targets |
| Real login as a seeded member, then Home, Profile, Smart Card, Notifications, Events, Bible | Real data shown, no demo strip, no errors |
| Backend on PostgreSQL 16 in production mode | All 39 Flyway migrations applied, schema validated, started in 11 seconds |
| Production smoke test | Register, login and member endpoints return 200. Member directory returns 403 for a plain member. Anonymous requests return 403. |
| Backend test suite (`gradle test`) | 59 of 62 pass. The 3 failures are Bible tests that download from getbible.net, which this test environment's network blocks. No backend code was changed. |
| Patch applied to an untouched copy of the original zip | Applies cleanly, result identical to the tested code |

## Issues found but not fixed (backend, outside the UI scope)

1. `GET /api/church/congregations` without `parishId` returns 500. A missing parameter should return 400 (fix in `GlobalExceptionHandler`), and the directory screen needs a call that lists congregations without a parish.
2. `GET /api/members/{id}/profile` returns "Profile not found" (400) for a newly registered member. The profile should be created on first read, as the directory already does.
3. Three Bible integration tests depend on a live external service. They should use a mocked provider so the suite passes offline and in CI.
4. The `.env` file in the shared zip contains a real looking `JWT_SECRET`. Treat it as exposed and generate a new secret for production.
