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

# Phase 2: real data on every member screen

Sections 18 to 26 cover roadmap tasks 2.1 to 2.7. The goal was that a newly registered member never sees sample content. Screenshots are in the Phase 2 review pack (before and after, same new member).

## 18. Church list endpoint and clear errors (2.1)

**Before.** `GET /api/church/congregations` without `parishId` returned 500. There was no way to list all congregations, so the directory could not use the API. Missing or badly formatted parameters anywhere in the API also returned 500.

**After.** Without `parishId` the endpoint returns every active congregation, sorted by name. With `parishId` it filters as before. A missing parameter, a wrong type or a bad date now returns 400 with a plain message, for example "Missing required parameter: parishId" or "Invalid date, use YYYY-MM-DD".

**Why.** A 500 means "the server is broken" and hides the real cause from the app and from logs. A 400 tells the caller what to fix.

**Files.** `ChurchStructureController.kt`, `ChurchStructureService.kt`, `GlobalExceptionHandler.kt`

## 19. Explore reads the church directory (2.2)

**Before.** Explore and the church pages showed 8 built-in sample churches to everyone, including real members. The header location pill could link to a sample church page that did not exist for real members (404).

**After.** Churches come from `/api/locator`, joined with `/api/church/congregations` for parish and presbytery. Service times, address, livestream status, website and map position come from the record. Empty fields are hidden instead of showing sample text. A church page offers "Make this my home church" to a member without one, "Your home church" on their own, and "Sign in to join" to visitors. Events are shown only on the member's own church page. Loading, error and empty states were added. The header pill now links to the member's real church.

**Why.** A member choosing a church needs the real directory. Sample churches looked real and could not be joined.

**Files.** `explore/page.tsx`, `explore/[slug]/page.tsx`, `lib/pcea/directory.ts` (new), `app-shell.tsx`

## 20. Ministries read the API, colours match the design document, Choir added (2.3)

**Before.** Ministries were built-in samples with leaders and members who do not exist. "Join" only changed local state. Four ministry colours did not match `docs/06-Frontend.md`, and the Choir had no page.

**After.** Ministries come from `/api/ministries` for the member's congregation. The page shows whether the member belongs, has a pending request or was declined. "Join this fellowship" sends a real join request (`POST /api/ministries/{id}/join-requests`), which stays after a reload. Events and announcements come from the ministry's own endpoints. Sample leaders and contacts appear only in demo mode. Colours now follow the design document: YPCMF blue `#1E90D6`, Women's Guild mauve `#A66B9E`, Youth green `#2D8B5F`, Evangelism teal `#2D7A6C`. The Choir has its own page and colour, purple `#6B5BA6`. Any ministry type without a colour uses a neutral grey.

**Why.** A join request must reach the people who approve it. The colours had drifted from the documented palette.

**Files.** `ministries/page.tsx`, `ministries/[slug]/page.tsx`, `lib/pcea/data.ts`, `lib/pcea/directory.ts`

## 21. Live reads streams and recordings (2.4)

**Before.** Live always showed a sample service, a sample sermon library and notes about provider setup.

**After.** The live player, "next service" and the upcoming list come from `/api/livestream` (scheduled, live, ended). Recordings come from `/api/media/sermons` plus ended streams that have a recording. Only https YouTube links are embedded. Any other link opens in a new tab. With nothing scheduled the page says "Nothing scheduled yet", and with no recordings "No recordings yet".

**Why.** Members open Live to watch their church. A sample player that never plays is misleading.

**Files.** `live/page.tsx`, `live/[slug]/page.tsx`

## 22. Giving only offers the member's own church (2.5)

**Before.** The church picker listed the 8 sample churches. The server already ignores the church sent by the app and uses the member's own congregation, so the choice in the picker had no effect.

**After.** Only the member's home church is offered. A member without one sees "Find and join your church" and cannot submit until they join. Notes no longer say "demonstration" in real mode. Payments still go through the simulation until M-Pesa is switched on, and the screen says so.

**Why.** The picker now matches what the server does, so a member cannot believe they gave to a different church.

**Files.** `giving/page.tsx`

## 23. Profile saves, and two security fixes (2.6)

**Before.** "Save changes" on Profile only changed the screen. `GET /api/members/{id}/profile` returned "Profile not found" for a new member, and the first save crashed with a 500. A member could change their own membership status through the profile endpoint. The profile response included the linked user record, which carries the password hash.

**After.** New endpoint `PUT /api/auth/me` saves the member's name and phone, with checks (name 2 to 120 characters, phone 9 to 15 digits). Email cannot be changed here. A new member gets an empty profile instead of an error, and the first save creates the row correctly. Only staff can change membership status. The password hash and the linked user record are never serialised. Profile and Smart Card show the member's real home church, real ministries and real signed credential. Empty fields say "Not set".

**Why.** Saving must save. A member must not be able to verify themselves, and no API response should ever contain a password hash.

**Files.** `AuthController.kt`, `AuthDtos.kt`, `User.kt`, `MemberProfile.kt`, `MembershipService.kt`, `MembershipController.kt`, `profile/page.tsx`, `smart-card/page.tsx`

## 24. Home shows only the member's own church

**Before.** `/api/events` returns events from every congregation, so a new member with no church saw another church's "Sunday Worship Service" as their own next service.

**After.** `GET /api/events?mine=true` returns only the signed-in member's congregation events (none if they have not joined). The member app uses it. Without `mine` the endpoint behaves as before, so the staff dashboard is unchanged. Home says "You have not joined a church yet" and points to Explore.

**Why.** Found during the Phase 2 exit check with a freshly registered account.

**Files.** `EventController.kt`, `EventService.kt`, `lib/pcea/live.ts`, `(member)/page.tsx`

## 25. Demo mode switch (2.7)

**Before.** Every build showed sample content and the demo role switcher to anyone not signed in, and the login page offered "Open the demonstration".

**After.** `NEXT_PUBLIC_DEMO_MODE=false` turns sample content off completely: visitors see real public data or an empty state, the role switcher and demo strip are hidden, the login and register pages no longer mention a demonstration, and Profile, Smart Card and Giving send signed-out visitors to the login page and back after sign in. The production Dockerfile and `docker-compose.prod.yml` set it to `false`. Local development keeps demo mode on by default. `frontend/.env.example` documents both settings.

**Why.** The production site must never show invented members, churches or payments.

**Files.** `lib/pcea/demo-mode.ts` (new), `lib/pcea/session.tsx`, `(member)/layout.tsx`, `login/page.tsx`, `register/page.tsx`, `app-shell.tsx`, `frontend/Dockerfile`, `docker-compose.prod.yml`, `frontend/.env.example`, `frontend/.gitignore`

## 26. Gradle wrapper

**Before.** `./gradlew` failed with "no main manifest attribute", so the backend could not be built or tested from the script.

**After.** The wrapper script was regenerated for Gradle 8.5 (the version the project already used).

**Why.** The build, tests and Docker image all start with `./gradlew`.

**Files.** `gradlew`

## Phase 2 verification

| Check | Result |
|---|---|
| TypeScript, ESLint | Pass (one warning that existed before) |
| Production build with `NEXT_PUBLIC_DEMO_MODE=false` | Pass |
| Default build (demo mode) | Pass. Signed-out visitors still see the sample content |
| New member, production build, 20 pages, desktop light and phone dark | No sample content, no role switcher, no demo strip, no script errors, no sideways overflow |
| Signed-out visitor, production build | Public pages show real data or empty states. Profile, Smart Card and Giving go to login |
| Seeded member: profile save, ministry join request | Both saved and still there after a reload |
| API checks | 400 for missing or bad parameters, empty profile for a new member, `PUT /api/auth/me` validation, `events?mine=true` scoped correctly |
| Backend tests | 59 of 62. The 3 failures are the Bible tests that need network access, as before |

---

# Phase 3 (in progress): church isolation

## 27. A member only sees their own church

**Before.** A check of every endpoint a plain member can call found these problems:

- **Search** (`GET /api/search`) returned whole account records for any match: email, phone, roles and guardian links (which can point to children's accounts), from every church. A brand new member with no church could list other people's contact details by typing one letter. It also returned other churches' events and posts.
- **Prayer requests** came back with the poster's user id even when they posted anonymously, and every church saw every other church's requests.
- **Announcements** had no church at all, so every member saw every church's notices.
- **Ministry events, announcements, projects and feed** could be read by anyone, from any church.
- **Livestreams** had no church. The Live page could show another church's service as the member's own, any church's media team could start or end any other church's stream, and Explore marked every church "Live" whenever any stream anywhere was live.

**After.**

- **Search:** people results are for staff only, inside their own church, and show only name and id. A platform administrator can search everyone. Events and posts come from the member's own church, and ministries from their own church plus national ones. Churches, sermons and Bible verses stay public. A search needs at least 2 characters.
- **Prayer requests** belong to the poster's church. Only that church sees them, and only the poster can see that an anonymous request is theirs. Praying for another church's request is refused.
- **Announcements** belong to the sender's church. Only a platform administrator can send a national notice (scope "ALL"), which every member sees. A member with no church sees national notices only.
- **Ministry content** is open to members of the ministry's own church. National ministries (no church) stay open to all. Other churches get 403.
- **Livestreams** belong to the church of the person who scheduled them. `GET /api/livestream?mine=true` returns the member's own streams, and the Live page uses it. Only the owning church's media team can start or end a stream. Explore matches each stream to its own church.
- Already correct and left alone: another member's giving, attendance, profile and communion records were refused, as were volunteer teams, small groups and committees from another church. Worship times and bulletins are public church information, like the directory.

**Why.** PCEA has many congregations on one system. Without these checks one church could read another's members, prayers and notices. The search leak was the most serious, because it exposed contact details and links to children.

**Also fixed.** Saving a profile for the first time could fail with a server error ("null identifier") on the production database setup. A first save is now an explicit insert. This was found by the new tests.

**Files.** `SearchController.kt`, `CommunicationService.kt`, `CommunicationController.kt`, `Communication.kt`, `LivestreamService.kt`, `LivestreamController.kt`, `Livestream.kt`, `LivestreamDtos.kt`, `MinistryAuthorizationService.kt`, `MinistryController.kt`, `MinistryFeedController.kt`, `MembershipService.kt`, migration `V059__scope_content_to_congregation.sql`, `frontend/src/lib/pcea/directory.ts`, `frontend/scripts/seed-demo.mjs`, new test `ChurchScopingIntegrationTest.kt`

## 28. Clear refusals, and recordings that belong to a church

**Before.**

- Asking for another member's attendance, giving, statement or profile, or another guardian's child account, was refused with 400 ("bad input"). The app could not tell a refusal from a typing mistake.
- Sermons and recordings had no church. Every church's recordings appeared in every member's Live page as if they were their own church's.
- There was no way to say which language a service was in. Churches such as PCEA Kikuyu Township stream an English service and a Kikuyu service, often on YouTube, and members could not tell them apart.

**After.**

- Those refusals return 403 ("not allowed"). Bad input still returns 400.
- A recording belongs to the church of the person who publishes it. `GET /api/media/sermons?mine=true` returns the member's own church's recordings plus national ones, and the Live page uses it. Only a platform administrator can publish a national recording (`"national": true`). A media team member who has not joined a church cannot publish, because the recording would belong to no one.
- Streams and recordings have an optional `language` field (up to 40 characters, free text so any language can be used). When a stream ends, the recording it creates keeps the stream's church and language.
- The Live page shows the language next to the live service, the upcoming services and each recording, and on the recording's own page.
- An ended stream no longer appears twice in the recordings list (once as the stream and once as the recording made from it).

**Why.** A member should know whether they were refused or made a mistake, and should see their own church's services in the language they want.

**Files.** `AttendanceController.kt`, `MembershipController.kt`, `GivingController.kt`, `AuthService.kt`, `Sermon.kt`, `Livestream.kt`, `MediaDtos.kt`, `LivestreamDtos.kt`, `MediaService.kt`, `MediaController.kt`, `LivestreamService.kt`, `LivestreamController.kt`, migration `V060__media_congregation_and_language.sql`, `frontend/src/lib/pcea/directory.ts`, `frontend/src/lib/pcea/data.ts`, `frontend/src/app/(member)/live/page.tsx`, `frontend/src/app/(member)/live/[slug]/page.tsx`. Tests: `ChurchScopingIntegrationTest.kt` (2 new tests), `MemberLifecycleIntegrationTest.kt`, `GivingAuthorizationTest.kt`

## 29. Bible tests run without internet (3.2)

**Before.** Three Bible tests downloaded chapters from getbible.net. Without internet, or on a network that blocks the site, they failed, so the suite was never fully green and a CI run could fail for reasons unrelated to the code.

**After.**

- The Bible provider address is a setting, `app.bible.provider-base-url`. It defaults to `https://api.getbible.net/v2`, so the app behaves exactly as before.
- The tests start a small local server (`FakeBibleProvider`) that serves saved copies of the provider's responses from `src/test/resources/bible-fixtures`: the translations list and John 3 in KJV and Swahili. The real API's addresses and formats are kept, so the app code under test is unchanged.
- One new test (the suite is now 72): a chapter the provider cannot supply returns the safe "temporarily unavailable" message. The Swahili test also checks that the provider's footnote markup is removed from the text.

**Why.** Tests must give the same answer on every machine. A failing test should mean broken code, not a blocked website.

**Files.** `BibleProviderService.kt`, `AbstractIntegrationTest.kt`, new `FakeBibleProvider.kt`, `BibleIntegrationTest.kt`, new folder `src/test/resources/bible-fixtures`

## 30. Automatic checks on GitHub (3.4)

**Before.** The GitHub workflow last ran in September 2026 and failed in 9 seconds, because `gradlew` was missing from `main` (restored on this branch in section 26). It also skipped every test (`build -x test`), never checked the frontend, and only ran for `main`.

**After.** The workflow runs on every push to `main` and `Iyann`, on pull requests into `main`, and by hand from the Actions tab. It has four jobs:

| Job | What it does |
|---|---|
| Backend tests | All backend tests, plus `PostgresMigrationTest`, which applies every migration to a real PostgreSQL 16 in Docker and validates the schema. Test reports are uploaded when something fails. |
| Frontend checks | `npm ci`, lint, type check, and the production build with demo mode off |
| Browser test | Starts a throwaway backend (in-memory database), loads the demo churches, builds and starts the production frontend, and runs the Playwright member journey (section 31) |
| Docker images | Builds the backend and frontend images, after the jobs above pass. Nothing is pushed or deployed. |

Also:

- Testcontainers upgraded from 1.19.3 to 1.21.4. The old version cannot talk to current Docker versions ("client version 1.32 is too old"), so the PostgreSQL test could not run at all.
- Current action versions (checkout v7, setup-java v6, setup-node v7, upload-artifact v7). GitHub warned that the old v4 versions are deprecated.
- A newer push to the same branch cancels the older run, and the workflow can only read the repository.

**Rehearsal here.** On a clean copy of the branch: backend 73 of 73 (72 plus the PostgreSQL test), lint, type check and production build pass. The Docker image builds could not be rehearsed, because containers in this environment have no internet access to download packages. GitHub's machines do, so the first run on GitHub confirms that job.

**Files.** `.github/workflows/ci-cd.yml`, `build.gradle.kts`

## 31. Browser test of a member's journey, and what it found (3.3)

**The test.** `frontend/e2e/member-journey.spec.ts` runs in a real browser against the production build and a real backend. A new member registers and picks a church, signs in, sees their own name and church on Home, opens their profile, edits their phone number (and checks it is still there after a reload), makes a simulated gift and opens its acknowledgement, then signs out and is sent back to sign in. It runs in CI (section 30) and passed 4 runs out of 4 here.

The old smoke test (`auth-smoke.spec.ts`) was removed. It tested the dashboard and menus from before the redesign, so it failed on the first screen.

**What it found, now fixed.**

- **Registration showed sample churches.** The church list on the registration page came from the built-in sample data (8 churches, the first one already selected), even in the production build, and the choice was thrown away. It now lists the real churches, starts at "I will choose later", and the chosen church becomes the member's home church on their first sign-in.
- **Pop-up windows ignored the Escape key** (edit details, gift acknowledgement, church join, ministry pledge). They now close with Escape, which keyboard and screen reader users rely on.
- **Home could read "Welcome back, ."** for a moment while the member's name loaded. It now reads "Welcome back." until the name arrives.
- **Visitors' browsers logged a 403 error** on Explore and registration, because the page asked for church details that need sign-in. Visitors now only request the public directory.

**Running it yourself.** Backend on port 8090, `npm run seed`, the production frontend on port 3000, `npx playwright install chromium` once, then `npm run test:e2e`. The steps are at the top of `frontend/playwright.config.ts`.

**Noticed, not changed yet.** The profile Settings tab still uses demonstration wording in the production build ("Session: Demo session", "Download a copy of what this demonstration holds"), and the header shows a disabled "Change demonstration role" button for signed-in members.

**Files.** `frontend/e2e/member-journey.spec.ts` (new), `frontend/e2e/auth-smoke.spec.ts` (removed), `frontend/playwright.config.ts`, `frontend/src/app/(auth)/register/page.tsx`, `frontend/src/app/(auth)/login/page.tsx`, new `frontend/src/lib/pcea/pending-church.ts`, new `frontend/src/lib/pcea/use-escape.ts`, `frontend/src/app/(member)/page.tsx`, `profile/page.tsx`, `giving/page.tsx`, `explore/[slug]/page.tsx`, `ministries/[slug]/page.tsx`, `frontend/src/lib/pcea/directory.ts`, `.github/workflows/ci-cd.yml`

## 32. Sign-in and registration fit laptop screens; the crest shows on phones

**Before.**

- On a laptop screen 650px tall, the sign-in page was 135px taller than the window and registration was 185px taller, so people had to scroll to see the whole form.
- The blue brand panel stretched to the height of the form, which left a large empty gap between the logo and the quote, and pushed "Faith · Love · Hope" below the window.
- On phones the PCEA crest above the form was blank. Its colours were defined with fixed ids, so a second crest on the page borrowed the colours of the first, and on phones the first sits in the hidden brand panel. The same could happen anywhere the crest appears twice.

**After.**

- The brand panel stays the height of the window, so the logo, quote and motto sit where they should.
- Less padding on short screens. The Google and phone sign-in buttons sit side by side on screens wider than a phone, and the demonstration note is one compact line.
- Registration puts email and mobile number side by side.
- Each crest has its own colour ids, so every copy renders in full colour.

| Screen | Sign-in page | Registration |
|---|---|---|
| Laptop 1280 x 650 | Fits (was 135px too tall) | 71px of scrolling (was 185px), button visible |
| Laptop 1366 x 768 | Fits (was 17px too tall) | Fits (was 67px too tall) |
| Desktop 1440 x 900 | Fits | Fits |
| Phone 390 x 844 | Fits (was 36px too tall) | Scrolls, as a long form must |

The member journey browser test still passes.

**Files.** `frontend/src/app/(auth)/layout.tsx`, `frontend/src/app/(auth)/login/page.tsx`, `frontend/src/app/(auth)/register/page.tsx`, `frontend/src/components/brand/pcea-crest.tsx`

## 33. Every page checked; the last old-style pages brought in line

**The check.** A sweep of every page: 37 pages plus a church, a ministry and an old church link, as a visitor, a member and an administrator, at phone (390 x 844), tablet (768 x 1024), laptop (1280 x 650) and desktop (1440 x 900), in light and dark mode. That is 384 page views. Each was checked for page errors, anything wider than the screen, crests rendering blank, and empty space above the title. Result: 0 problems.

**What it found, now fixed.**

- **Forgot password and Reset password still used the old design**: a white card inside the new layout, a second logo on phones, and different headings, fields and buttons. Both now match the sign-in page.
- **Both pages, and Sign out in the "All sections" menu, called the backend on port 8080** when no address was configured, while the rest of the app uses 8090. On a default local setup, "Send reset link" did nothing and the server never heard about a sign-out. All three now use the app's shared setting.
- **Old church links** (`/churches/<id>`) opened a separate, older church page with old branding ("PCEA Church App"). They now open the church's page in Explore, which uses the same id, so links already shared keep working.
- **On phones and tablets, short forms sat in the middle of the screen** with an empty band above them (up to 435px on a tablet). They now start near the top. On larger screens they stay centred beside the brand panel.

**New browser tests** (`frontend/e2e/password-reset.spec.ts`): forgot password reaches the backend and shows the same message whether or not the account exists; reset password explains a missing or expired link. With the member journey, the browser suite is 3 tests, all passing.

**Files.** `frontend/src/app/(auth)/forgot-password/page.tsx`, `frontend/src/app/(auth)/reset-password/page.tsx`, `frontend/src/app/(auth)/layout.tsx`, `frontend/src/app/churches/[id]/page.tsx`, `frontend/src/app/(dashboard)/locator/page.tsx`, `frontend/src/components/pcea/more-menu.tsx`, new `frontend/e2e/password-reset.spec.ts`

## Phase 3 verification so far

| Check | Result |
|---|---|
| New tests (`ChurchScopingIntegrationTest`, 10 tests) | Pass |
| Whole backend suite | 72 of 72 with no internet access, plus the PostgreSQL migration test in Docker (73 of 73) |
| Live check with two churches on the running backend (30 checks) | 30 of 30 pass |
| Migrations on PostgreSQL 16 | All 41 applied up to V060, schema validated, app started |
| Frontend type check, lint, production build | Pass |
| Browser tests (member journey, password help pages) | 3 of 3 pass; the CI job's steps rehearsed on a clean copy |
| Every page, 3 roles, 4 screen sizes, light and dark (384 views) | 0 problems |
| Grace's Live, Explore and Home pages | Her church only. Church B's live stream does not mark her church "Live" |

## 34. Plain hyphens instead of long dashes

**Before:** the browser tab read "PCEA [long dash] Presbyterian Church of East Africa", and long dashes (em and en dashes) appeared in the installed app's name, page text, backend messages, comments and docs.
**After:** every one is a plain hyphen "-". The tab now reads "PCEA - Presbyterian Church of East Africa". 742 replacements in 144 files, including two written as `&mdash;` code on the privacy page and the old dashboard.

Left alone on purpose: four comment lines inside database migrations V046, V047, V048 and V057. Flyway checks each migration file byte for byte, so editing an applied one stops an existing database from starting. Members never see these lines.

| Check | Result |
|---|---|
| Text on screen, page title, button labels and hints on 48 pages (visitor, member, admin) | No long dash left |
| Backend tests | 72 of 72 pass |
| Frontend type check, lint, production build | Pass |
| Browser tests | 3 of 3 pass |

## 35. Installable app (PWA) with the new logo

Harrison chose logo design 1, **Word and Flame**: the burning bush rising from the open Bible, with the cross at its heart, on navy. It was made in Canva and downloaded at 2048 x 2048, and every icon below is cut from that file.

**Before:** the app had a manifest file but it pointed only at the crest SVG, so many Android phones would not offer "Install". There was no service worker, so with no signal the browser showed its own error page. Link previews (WhatsApp, Facebook) had no picture.

**After:**

1. **Icons.** The browser tab icon (16, 32, 48px), the iPhone home-screen icon (180px), the Android icons (192 and 512px) and Android's "maskable" versions, which leave room for phones that cut icons into circles. The loading, error and "page not found" screens use the same mark.
2. **Manifest.** Named "PCEA Connect", opens full screen without the browser bar, navy launch screen, and long-press shortcuts to Live, Explore and Give.
3. **Service worker** (`public/sw.js`). Pages already opened still open with no connection; any other page shows a branded "You are offline" page with a Try again button, which reloads by itself when the connection returns. It never stores member data: API responses, other sites and anything that is not a plain page load are always fetched fresh. It runs in production builds only.
4. **Install card.** On phones that support it (Android Chrome, Edge), a small card offers "Install PCEA Connect". On iPhone it explains Share, then Add to Home Screen. It never shows inside the installed app, and "Not now" hides it for 30 days.
5. **Link previews.** Sharing a PCEA Connect link on WhatsApp or Facebook shows the logo (1200 x 630). The site address for previews is set with `NEXT_PUBLIC_SITE_URL` (defaults to `https://pcea-connect.com`).

The header in the app still shows the official PCEA crest, as before.

| Check | Result |
|---|---|
| Chrome's own installability check | No errors |
| New browser tests (`e2e/pwa.spec.ts`): manifest and icons, offline behaviour, install card | 3 of 3 pass |
| All browser tests | 6 of 6 pass |
| Every page, 3 roles, 4 screen sizes, light and dark (384 views) | 0 problems |
| Frontend type check, lint, production build | Pass |

## 36. Old archived pages removed

The `archive/legacy-dashboard` folder held six pages from the old dark design (the old landing page, giving, ministries, profile and works). Nothing in the app used them, and because they sat outside the `frontend` folder, code editors such as VS Code showed them full of errors (their imports could not be found). The folder is removed; git history still has every file. The old addresses (`/dashboard`, `/livestream`, `/locator`, `/membership-card`, `/sermons`) still redirect to the new pages.

## 37. The new logo throughout the app

**Before:** the installed app icon used the new Word and Flame logo (section 35), but inside the app the old drawn crest was still in the top bar, the footer, the sign-in pages, the membership card and the faint watermarks on banners.

**After:** one logo everywhere, through one component, `PceaMark` (`frontend/src/components/brand/pcea-mark.tsx`):

- **On light backgrounds** (top bar, footer, sign-in page on phones): the logo on its navy rounded square, the same as the installed app icon. On ivory the logo's white Bible and cross would disappear without the navy behind them.
- **On navy backgrounds** (sign-in side panel, membership card, home, Live, church and Works banners, and their watermarks): the logo on a transparent background (`public/pcea-mark.png`), cut from the full-size Canva file.

The old crest drawing (`pcea-crest.tsx`, `pcea-crest.svg`) and the one-off script that turned it into a picture are removed; git history keeps them.

| Check | Result |
|---|---|
| Every page, 3 roles, 4 screen sizes, light and dark (384 views) | 0 problems |
| Browser tests | 6 of 6 pass |
| Frontend type check, lint, production build | Pass |

---

## 38. Fonts served from the app, so CI builds no longer fail on Google Fonts

The GitHub Actions frontend build failed with "Module not found: Can't resolve '@vercel/turbopack-next/internal/font/google/font'" and "next/font/google queries have exactly one entry". The app code was not at fault. Google Fonts sometimes answers with font addresses that have no file extension, and Turbopack cannot read them (vercel/next.js#99114, no released fix). A rerun usually passes, but the same failure could block any build.

- `src/app/layout.tsx` now uses `next/font/local` instead of `next/font/google`.
- The two fonts live in `src/app/fonts`: the latin variable files of Plus Jakarta Sans (weights 200 to 800) and Source Serif 4 (weights 400 to 700), taken from @fontsource-variable, which republishes the Google Fonts files. Their SIL Open Font Licences sit beside them, as the licence requires.
- The CSS variables `--font-jakarta` and `--font-serif` are unchanged, so no page changes.
- Only the latin set is included. It covers English, Kiswahili and accented letters such as é and ü.

| Check | Result |
|---|---|
| Production build | Pass, with no requests to Google Fonts |
| References to fonts.googleapis.com or fonts.gstatic.com in the build | 0 |
| Fonts in the browser | Both load from the app |
| PWA browser tests | 3 of 3 pass |
| Type check and lint | Pass (only the 6 warnings that were already there) |

---

## 39. "PCEA Connect" on one line, with a people icon

The small line under "PCEA" in the top bar and on the sign-in pages said "Digital Church" in tiny capitals. The name now reads on one line: "PCEA" in the serif, then a small gold people icon and "Connect" in grey. Connect is the app's name on phones and in the install prompt, and the people icon stands for church community. The gold matches the flame in the logo.

- New `src/components/brand/pcea-wordmark.tsx` (`PceaWordmark`), used in `app-shell.tsx` and `(auth)/layout.tsx`.
- On phones narrower than 400px the top bar shows only "PCEA", so the buttons keep their room, as the old small line did. The sign-in pages always show the full name.
- The home link is announced to screen readers as "PCEA Connect home". The icon is hidden from screen readers.

| Check | Result |
|---|---|
| Screens at 360, 400, 430, 768 and 1280 px, light and dark | No sideways overflow, name fits beside the buttons |
| PWA browser tests | 3 of 3 pass |
| Type check, lint, production build | Pass (only the 6 warnings that were already there) |

---

## Verification (Phase 1)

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

1. Fixed in Phase 2 (section 18). `GET /api/church/congregations` without `parishId` returned 500. A missing parameter should return 400 (fix in `GlobalExceptionHandler`), and the directory screen needs a call that lists congregations without a parish.
2. Fixed in Phase 2 (section 23). `GET /api/members/{id}/profile` returned "Profile not found" (400) for a newly registered member. The profile should be created on first read, as the directory already does.
3. Three Bible integration tests depend on a live external service. They should use a mocked provider so the suite passes offline and in CI.
4. The `.env` file in the shared zip contains a real looking `JWT_SECRET`. Treat it as exposed and generate a new secret for production.
