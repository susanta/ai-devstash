# Current Feature: Email Verification on Register

## Status

In Progress

## Goals

- Registering with email/password creates the user with `emailVerified = null` and sends a verification email through Resend
- The email contains a single-use link that expires (e.g. 24 h); clicking it sets `User.emailVerified` and consumes the token
- Only a hash of the verification token is stored (reuse the existing `VerificationToken` model: `identifier` = email, `token` = SHA-256 hash, `expires`)
- Verification link lands on a page/route that shows success, expired or invalid states, then leads to `/sign-in` with a "Email verified, you can now sign in" message
- Email/password sign-in is blocked until the email is verified, with a clear message (not the generic invalid-credentials error) and a way to resend the verification email
- Resend verification email action/endpoint that replaces any previous token for that email and doesn't reveal whether the email is registered
- GitHub OAuth sign-in is unaffected
- After registering, the toast and redirect tell the user to check their email (replaces "You can now sign in")
- `npm run build` and `npm run lint` pass

## Notes

- Inline request: "Setup email verification on register. Users need to click on the link in their email. We are using Resend. The RESEND_API_KEY is in the .env file"
- `RESEND_API_KEY` is set in `.env`. No sender address or app URL env var exists yet. Likely additions: `EMAIL_FROM` and an app base URL for building links (or derive it from `AUTH_URL`/the request). Add placeholders to `.env.example`
- Resend's test sender `onboarding@resend.dev` can only deliver to the Resend account owner's own email. Sending to other addresses needs a verified domain
- Verify the Resend Node SDK (`resend` package, `emails.send`) and Auth.js conventions with Context7 before writing code
- Schema already has `User.emailVerified` and the `VerificationToken` model (`verification_tokens`), so no migration is expected
- The seeded demo user already has `emailVerified` set. Existing dev test users (`test@test.com`, `trim@test.com`, `susanta.ui@test.com`, `toast@test.com`) are unverified and would be blocked
- Credentials check lives in `src/lib/auth/credentials.ts` (`authorizeCredentials`) and the `signInWithCredentials` server action (`src/actions/auth.ts`); register route is `src/app/api/auth/register/route.ts`; register UI is `src/components/auth/RegisterForm.tsx`
- The proxy skips `/api/*`; a verification page under a public route (e.g. `/verify-email`) passes through the proxy as public
- Decisions to settle at start:
  - Verification link target: a page (`/verify-email?token=…`) or an API route that redirects
  - Existing unverified dev users: mark them verified, delete them, or leave them blocked
  - Sender address (`EMAIL_FROM`) and app URL source
  - Should a verified-email sign-in be required for users who already have a session (likely no, sessions only exist for verified users after this)
- Decisions (at start): link goes to a public `/verify-email` page (success / expired / invalid states, resend option on failure); existing unverified dev users stay blocked; `EMAIL_FROM="DevStash <onboarding@resend.dev>"` for now (delivers only to the Resend account owner's email until a domain is verified)
- Deferred rate limiting (follow-up #8) also matters for the resend endpoint; note the risk if not added now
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
- Fix: Auth Proxy Matcher — catch-all proxy matcher (skips `api`, `_next` internals, static files; prefetches included) so token rotation from any `auth()` call can write the cookie; `PROTECTED_PATH_PREFIXES` (`/dashboard`, `/profile`, `/items`, `/collections`) + `isProtectedPath()` in `src/lib/auth/routes.ts`, other routes public; verified rotation on `/` survives the grace window. Rate limiting and minor follow-ups (#2, #7, #9, #10) still deferred in `context/fixes/auth-refresh-token-followups.md` (Completed)
