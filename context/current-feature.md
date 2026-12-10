# Current Feature: Fix - Auth Proxy Matcher

## Status

In Progress

## Goals

- **#1 Proxy matcher (UI glitch: unexpected sign-outs):** proxy runs on all app routes except `api`, `_next/static`, `_next/image`, `favicon.ico` and static files, so token rotation always happens where the cookie can be written. Protected path prefixes (`/dashboard`, `/profile`, `/items`, `/collections`) defined as a constant and redirect to `/sign-in` (with `SessionExpired` on `RefreshTokenError`). Public routes (`/`, `/sign-in`, `/register`) pass through, and signed-in users are still bounced from `/sign-in` and `/register`
- Status table in `context/fixes/auth-refresh-token-followups.md` updated for item 1
- `npm run build` and `npm run lint` pass

## Notes

- Spec: `context/fixes/auth-refresh-token-followups.md` (item 1 only)
- Scope: the user chose to do only the proxy matcher now. #4 rate limiting (security, before launch) is deferred. Also left for later, as non-critical: #2 ciphertext cleanup (hygiene; it can't be used after the grace window), #3 case-insensitive emails (no mixed-case users today), #5 72-byte password limit (nit), #6 precomputed dummy hash (nit). Items 3, 4, 11 and 12 in the table stay accepted
- #1: the matcher today is `/dashboard/:path*`, `/profile/:path*`, `/sign-in`, `/register`, so any new page outside it that calls `auth()` can cause reuse-detection sign-outs about 30 s after a rotation. With a catch-all, the proxy (and possible rotation) also runs on `/`
- Verify Next.js 16 proxy matcher syntax with Context7 before writing code
- Keep commits on local `main`; don't push until asked
- Use the Neon `development` branch for DB checks

## History

- Initial Next.js 16 + Tailwind v4 setup, boilerplate cleaned up
- Added project context docs (`CLAUDE.md`, `context/`)
- Dashboard UI Phase 1 — ShadCN init (button, input, kbd), `/dashboard` route with layout, dark mode default, top bar with search and new item/collection buttons (display only), sidebar/main placeholders (Completed)
- Dashboard UI Phase 2 — collapsible ShadCN sidebar (icon mode on desktop, drawer on mobile), item types with colored icons linking to `/items/TYPE`, favorite and recent collections, user avatar area, hamburger/panel toggle in top bar, type color theme tokens (Completed)
- Fix: sidebar icon colors — moved type color tokens into `@theme inline` (Completed)
- Dashboard UI Phase 3 — main area with 4 stats cards, recent collections grid, pinned item cards with content preview, 10 recent items list, type-colored card borders (Completed)
- Database Setup — Prisma 7 (`prisma-client` generator, `prisma.config.ts`, `@prisma/adapter-pg`) with Neon PostgreSQL, initial schema + NextAuth models via `init` migration, Prisma client singleton, idempotent seed for system item types, `scripts/test-db.ts` connection test (Completed)
- Seed Data — demo user (bcryptjs, 12 rounds), 7 system item types, 5 collections with 18 items (`prisma/seed.ts` + `prisma/seed-data.ts`), re-runnable seed, `scripts/test-db.ts` expanded to fetch, display and verify the demo data (Completed)
- Dashboard Collections — recent collection cards, stats cards and summary line now read from Neon via Prisma (`src/lib/db/collections.ts`, `items.ts`, `users.ts`), border color from most-used type, type icons per collection, Suspense + skeletons for streamed DB data (Completed)
- Dashboard Items — pinned item cards and 10 recent items now read from Neon via Prisma (`getPinnedItems`, `getRecentItems` in `src/lib/db/items.ts`), type-based icons and borders, pinned section hidden when empty, skeleton fallbacks, mock item helpers removed (Completed)
- Stats & Sidebar — sidebar item types with per-type counts and collections (favorites with stars, recents with most-used-type colored dots) now read from Neon via Prisma (`getSidebarItemTypes`, `getSidebarCollections`), "View all collections" link, Suspense skeletons, mock collection helpers removed; stats already on DB (Completed)
- Add Pro Badge to Sidebar — subtle outline ShadCN `Badge` reading "PRO" on File and Image types (sidebar border, muted text, uppercase, wider tracking), hidden in icon-collapsed mode; Pro types still from `PRO_ITEM_TYPES` (Completed)
- Code Scan Quick Wins — `getPinnedItems` takes a limit (`PINNED_ITEMS_LIMIT = 6`), sidebar favorite collections capped (`FAVORITE_COLLECTIONS_LIMIT = 10`), `src/app/dashboard/error.tsx` error boundary with `retry()`, formatting fix and `next.config.ts` placeholder removed; larger scan findings deferred (Completed)
- Auth Phase 1 — NextAuth v5 (pinned `5.0.0-beta.32`, no stable v5 on npm) + `@auth/prisma-adapter`, split config (`auth.config.ts` GitHub only, `auth.ts` Prisma adapter + JWT 7-day sessions), `src/proxy.ts` protects `/dashboard/*` using full `@/auth` (Node runtime), app-level rotating refresh tokens (`RefreshToken` model via `add_refresh_tokens` migration, 15-min access window, SHA-256-hashed single-use tokens, 7-day idle / 30-day absolute family, 30 s grace with AES-GCM-encrypted successor, reuse revokes family, sign-out revokes family) in `src/lib/auth/`; deferred: widen proxy matcher before non-dashboard pages call `auth()`, clear `replacedByCiphertext` after grace (Completed)
- Auth Phase 2 — Credentials provider (edge-safe placeholder in `auth.config.ts`, real `authorize` in `auth.ts` via `src/lib/auth/credentials.ts`), Zod schemas in `src/lib/validations/auth.ts` (trimmed/lowercased email, 8–72 char password, passwords match), bcrypt helpers with dummy-hash timing protection (`src/lib/auth/password.ts`), `POST /api/auth/register` (201/400/409/500, P2002 race handled, no auto sign-in), credentials sign-ins reuse phase 1 refresh tokens, Zod added; deferred findings tracked in `context/fixes/auth-refresh-token-followups.md` (Completed)
- Auth Phase 3 — custom `/sign-in` (credentials server action, GitHub button, inline + generic errors, `SessionExpired`/`OAuthAccountNotLinked` messages, safe `callbackUrl`) and `/register` (client Zod validation, posts to `/api/auth/register`, success toast + redirect to `/sign-in`); `pages.signIn`/`pages.error` → `/sign-in`; proxy redirects (callbackUrl, SessionExpired, signed-in users bounced from auth pages) with matcher `/dashboard`, `/profile`, `/sign-in`, `/register`; sidebar user area from the session with reusable `UserAvatar` (image or initials) and dropdown (Profile, Sign out via server action that revokes the token family); minimal protected `/profile` sharing new `AppShell`; shadcn dropdown-menu, label, sonner added; dashboard data still uses the demo user (separate feature) (Completed)
