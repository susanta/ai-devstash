# Current Feature: Email Verification Toggle

## Status

In Progress

## Goals

- Add a server-only env flag `EMAIL_VERIFICATION_ENABLED` and read it in one place (e.g. `isEmailVerificationEnabled()` in `src/lib/auth/email-verification.ts`)
- Flag on: current behavior unchanged (register sends the email, unverified credentials sign-in is blocked, resend works)
- Flag off: register creates the account without sending a verification email or creating a token
- Flag off: credentials sign-in skips the `emailVerified` check, so `EmailNotVerifiedError` is never thrown
- Flag off: `resendVerificationEmail` sends nothing and still returns its neutral response
- Register API tells the client whether verification is required, and the register toast reads "Account created, you can sign in now" when it is off (no "check your email")
- Add `EMAIL_VERIFICATION_ENABLED` to `.env.example` (if it exists) with a short comment
- `npm run build` passes; verified in the browser with the flag off (register any email, then sign in) and on (sign-in blocked until verified)

## Notes

- Why: Resend has no verified domain yet, so it only delivers to the Resend account's own address. Other emails can't verify and can't sign in.
- Env var over a DB or admin setting: it's simple, set per environment, and needs no migration. Changing it needs a server restart.
- Defaults to **on** when the variable is unset (the safe default for production). Set `EMAIL_VERIFICATION_ENABLED=false` in local `.env` for now.
- Parse strictly: only `"false"` (case-insensitive, trimmed) turns it off, so a typo can't disable verification by accident.
- With the flag off, `emailVerified` stays `null`: accounts are not marked verified. If the flag is turned on later, those users get the "verify your email" prompt at sign-in and can use the existing resend flow. This avoids marking unchecked emails as verified.
- `/verify-email` page and `GET /api/auth/verify-email` stay as they are. Old links still work either way.
- GitHub OAuth is unaffected.
- Don't edit `context/project-overview.md`.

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
- Fix: Auth Proxy Matcher — catch-all proxy matcher (skips `api`, `_next` internals, static files; prefetches included) so token rotation from any `auth()` call can write the cookie; `PROTECTED_PATH_PREFIXES` (`/dashboard`, `/profile`, `/items`, `/collections`) + `isProtectedPath()` in `src/lib/auth/routes.ts`, other routes public; verified rotation on `/` survives the grace window. Rate limiting and minor follow-ups (#2, #7, #9, #10) still deferred in `context/fixes/auth-refresh-token-followups.md` (Completed)
- Email Verification on Register — Resend SDK (`src/lib/email/resend.ts`, `EMAIL_FROM` defaults to `onboarding@resend.dev`), register sends a verification email; single-use SHA-256-hashed tokens in `VerificationToken` (24 h, replaced on resend); `GET /api/auth/verify-email` consumes the token and redirects to the public `/verify-email` page (success / expired / invalid + resend form); unverified email/password sign-in blocked via `EmailNotVerifiedError` (only after a correct password) with a resend button; `resendVerificationEmail` server action (neutral response, 60 s cooldown); links from `APP_URL`, never the Host header; register toast asks to check email; GitHub unaffected. Also added `npm run db:cleanup` (dry run by default, `--confirm` deletes all non-demo users and their content) (Completed)
