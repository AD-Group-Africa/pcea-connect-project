# PCEA Connect: Frontend Documentation
**Version 1.0**

## Framework
- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS
- ShadCN UI

## Pages (49 routes; full list in the next build output)
/login, /register, /forgot-password, /reset-password, /dashboard, /feed, /livestream, /notifications, /media, /locator, /church, /members, /events, /giving, /ministries, /attendance, /pastoral-care, /bible, /analytics, /admin, /volunteer, /search, /membership-card, /sermons

## Design System
- Source of truth: `src/app/globals.css` (see `docs/UI_UX_CHANGE_LOG.md`)
- Light theme: ivory paper #FBF8F1, navy ink #0B1733, royal blue #1B2E8C, flame red #D0202A, gold #E8B71B
- Dark theme: deep navy background, ivory text, lifted royal blue; switch in the header with a colour bleed transition
- Typography: Source Serif 4 (headings), Plus Jakarta Sans (body)
- Ministry accents: PCMF maroon, YPCMF sky blue, Woman's Guild mauve, Youth green, Sunday School orange, Choir purple, Mission teal
- Accessibility: 44px touch targets, ARIA labels, reduced motion respected

## Production Build
npm run build && npm start
