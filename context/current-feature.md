# Current Feature: Rate Limiting for Auth

## Status

In Progress

## Goals

- Add `@upstash/ratelimit` + `@upstash/redis`; reusable utility in `src/lib/rate-limit.ts` with one sliding-window limiter per action and a `checkRateLimit(limiter, key)` helper returning `{ success, remaining, reset }`
- Fail open: if `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are missing or Upstash errors, allow the request and log the error (local dev works without Upstash)
- Client IP helper: first entry of `x-forwarded-for` (set by Vercel), then `x-real-ip`, then `"unknown"`; works with a `Request` (API routes, NextAuth `authorize`) and with `headers()` (server actions)
- Limits (from the spec, mapped to where the code actually runs):

  | Action | Where it runs | Limit | Key |
  |---|---|---|---|
  | Sign-in (credentials) | `authorizeCredentials` (covers both the `signInWithCredentials` action and direct POSTs to `/api/auth/callback/credentials`) | 5 / 15 min | IP + email |
  | Register | `POST /api/auth/register` | 3 / 1 h | IP |
  | Forgot password | `requestPasswordReset` server action | 3 / 1 h | IP |
  | Reset password | `resetPassword` server action | 5 / 15 min | IP |
  | Resend verification | `resendVerificationEmail` server action | 3 / 15 min | IP + email |

- Register API returns `429` with `{ success: false, error: "Too many attempts. Please try again in X minutes." }` and a `Retry-After` header (seconds)
- Server actions can't send a 429, so they return `{ success: false, error: "Too many attempts. Please try again in X minutes." }` with the same message
- Sign-in: `authorizeCredentials` throws a new `RateLimitedError` (`CredentialsSignin` subclass, own `code`) before checking the password; `signInWithCredentials` maps it to the "Too many attempts…" message
- Frontend shows rate limit errors as a toast (sign-in, register, forgot password, reset password, resend verification); other errors keep their current display
- Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to `.env.example` with a comment
- Mark follow-up #8 (rate limiting) as fixed in `context/fixes/auth-refresh-token-followups.md`
- `npm run build` passes; verified with real Upstash keys: the 6th sign-in attempt within 15 min is blocked with the message, register returns 429 with `Retry-After`, and the app still works with the Upstash variables removed

## Notes

- Spec: `context/features/rate-limiting-spec.md`. The spec lists API routes, but only register is an API route here. Forgot password, reset password and resend verification are server actions, and sign-in goes through a server action into NextAuth's credentials callback. Limits are applied where each one really runs.
- Limiting sign-in inside `authorizeCredentials` (NextAuth v5 passes the `Request` as its second argument) means an attacker can't skip the limit by posting straight to `/api/auth/callback/credentials`. Check the NextAuth docs to confirm the `authorize` signature.
- The minutes in the message come from the limiter's `reset` time, rounded up (minimum 1 minute).
- Every attempt counts, including successful ones, as in the spec (no reset on success).
- The existing 60 s per-email cooldowns on forgot password and resend verification stay; the new limits sit on top.
- `x-forwarded-for` can be faked by clients when the app isn't behind a proxy that overwrites it. On Vercel it's set by the platform, so it's fine there.
- Use Upstash's `prefix` option (e.g. `devstash:ratelimit:<action>`) so keys are easy to find. Check the current `@upstash/ratelimit` docs before writing the utility.
- You need to create an Upstash Redis database and put the two variables in `.env` (for testing) and `.env.production`.
- Not in the spec, so not included unless you ask: a limit on change password (the auth audit's Low finding) and on `/api/auth/verify-email`.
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
- Email Verification Toggle — `EMAIL_VERIFICATION_ENABLED` env flag read by `isEmailVerificationEnabled()` in `src/lib/auth/email-verification.ts` (on unless exactly `false`, trimmed/case-insensitive); when off, register sends no email or token, credentials sign-in skips the `emailVerified` check, resend action is a no-op with its neutral response; `emailVerified` stays `null` (not auto-verified); register API returns `verificationRequired` and the toast says "You can sign in now"; documented in `.env.example`; local `.env` set to `false` until Resend has a verified domain (Completed)
- Forgot Password — "Forgot password?" link on `/sign-in`, public `/forgot-password` (`requestPasswordReset` server action, neutral response, 60 s cooldown, only accounts with a password; after sending shows a "Check your email" confirmation with a "Try a different email" button) and `/reset-password` (token checked without consuming; `Referrer-Policy: no-referrer`); reset tokens reuse `VerificationToken` with a `password-reset:` identifier prefix (no migration), single-use, SHA-256-hashed, 1 h TTL, replaced per request (`src/lib/auth/password-reset.ts`, template `src/lib/email/templates/reset-password.ts`); `resetPassword` action consumes the token, saves the new bcrypt hash, sets `emailVerified` and revokes all refresh tokens in one transaction, then redirects to sign-in with a success message; email verification and reset tokens can't be used for each other; `db:cleanup` removes reset tokens; shared `escapeHtml` and password Zod rules. Known gaps: other sessions end within the 15-min access window, request timing can hint whether an account exists, cooldown isn't atomic (Completed)
- Profile Page — `/profile` reads the signed-in user (not the demo user): info card with `UserAvatar`, name, email and "Member since" (`getProfileUser` in `src/lib/db/users.ts`, exposes `hasPassword`, never the hash); usage stats with total items, total collections and a per-type breakdown of the 7 system types (reuses `getItemStats`, `getCollectionStats`, `getSidebarItemTypes`); change password form only for accounts with a password (`changePassword` in `src/actions/profile.ts`: checks current password, saves new hash, revokes all refresh tokens, signs out to sign-in with "Password updated"); danger zone with shadcn `alert-dialog` confirmation (`deleteAccount`: deletes the user with cascaded content and verification/reset tokens, then signs out; demo account refused); `changePasswordSchema` reuses password rules; components in `src/components/profile/`; spec in `context/features/profile-spec.md` (Completed)
