# Homepage

## Overview

Turn the static mockup in `prototypes/homepage/` (`index.html`, `styles.css`, `script.js`) into the real public homepage at `/` (`src/app/page.tsx`, currently a placeholder `<h1>`). Same sections, copy and animations as the mockup, rebuilt with Next.js, Tailwind v4 and shadcn/ui. The prototype folder stays as is.

## Requirements

### Structure

- Server components by default; `'use client'` only for:
  - `HomeNav` scroll state (more opaque past 16px)
  - `ChaosIcons` (`requestAnimationFrame` drift, wall bounce, rotation/scale pulse, cursor repel, paused off screen, kept in bounds on resize, still under `prefers-reduced-motion`)
  - `PricingSection` billing toggle (shadcn `Switch`, Monthly $8/month ↔ Yearly $72/year, "$6/month, billed yearly")
  - `Reveal` wrapper for fade-in on scroll (`IntersectionObserver`; content visible without JS and with reduced motion)
- Components in `src/components/home/`, one per section: `HomeNav`, `HeroSection` (text + `ChaosPanel`, arrow, `DashboardPreview`), `FeaturesSection`, `AiSection`, `PricingSection`, `CtaSection`, `HomeFooter`
- `src/app/page.tsx` only composes the sections; set page `metadata` (title + description from the mockup)

### Styling

- Tailwind utilities and shadcn components (`Button`, `Badge`, `Card`, `Switch`) like the rest of the app; no CSS file ported from the prototype, no inline styles
- Keyframes (arrow pulse, tag stagger, reveal) go in `globals.css` as `@theme`/`@utility` entries only where Tailwind has no built-in
- Use the app's type colors and `ITEM_TYPE_ICONS`/`ITEM_TYPE_*_COLORS` from `src/lib/constants/item-types.ts`, **not** the mockup's palette (the mockup's prompt/command/note/link colors differ from the app)
- Lucide icons instead of the mockup's hand-written SVGs (logo uses `Layers`, like `TopBar`)
- Dark theme, responsive as the mockup: hero visual stacks below `md` with the arrow rotated 90°, one-column grids on mobile, no horizontal overflow at 360px

### Clean & DRY

- Repeated content as typed constant arrays mapped to markup: features, AI checklist, pricing plans/features, footer links, chaos icons, dashboard preview cards, AI tags (e.g. `src/lib/constants/homepage.ts` or local to each component)
- Shared `SectionHeader` (eyebrow, title, lead) and `Logo` (nav + footer); plan cards from one `PricingCard` component
- Prices from one source (`PRO_PRICE_MONTHLY = 8`, `PRO_PRICE_YEARLY = 72`) so the "Save 25%" and per-month figures are computed, not hard-coded
- Pure animation math (step, bounce, repel) in a helper so `ChaosIcons` stays small

### Links & Buttons

| Element                                      | Destination                                         |
| -------------------------------------------- | --------------------------------------------------- |
| Logo (nav, footer)                           | `/` (top of page)                                   |
| Features / Pricing (nav, footer)             | `#features` / `#pricing` (smooth scroll)            |
| Sign In                                      | `SIGN_IN_PATH` (`/sign-in`)                         |
| Get Started, Get Started Free, Start for free | `REGISTER_PATH` (`/register`)                      |
| See Features                                 | `#features`                                         |
| Upgrade to Pro                               | `REGISTER_PATH` (no Stripe yet)                     |
| Signed in: nav shows "Dashboard" instead of Sign In / Get Started | `DEFAULT_SIGNED_IN_PATH` (`/dashboard`) |

- Use the route constants from `src/lib/auth/routes.ts` and `next/link`
- Session check with `getSessionUserId()` (after `await connection()`) inside a `<Suspense>` boundary so the rest of the page stays static
- Footer: drop links with no page yet (Changelog, Docs, Blog, Support, About, Privacy, Terms); keep Product links and the copyright with the current year

### Accessibility

- Skip link, visible focus rings, decorative visuals `aria-hidden`, chaos icon names as `sr-only` text, `Switch` labelled by Monthly/Yearly (labels clickable)

## Notes

- `/` is already public (not in `PROTECTED_PATH_PREFIXES`); no proxy changes
- No server actions or `src/lib` logic beyond constants and the animation helper; add unit tests for the animation helper and price math if they live in `src/lib`
- Check in the browser at 1440px and 360px: animations, toggle, every link, signed-in vs signed-out nav, reduced motion
