# Current Feature: Forgot Password

## Status

In Progress

## Goals

- "Forgot password?" link on `/sign-in` (by the password field) goes to a public `/forgot-password` page
- `/forgot-password`: email form posts to a `requestPasswordReset` server action that always returns the same neutral message ("If an account exists for that email, a reset link is on its way")
- Reset tokens live in the existing `VerificationToken` model, with `identifier` = `password-reset:<email>`, so they never clash with email verification tokens (`identifier` = plain email). No schema change, no migration
- Tokens are single-use, 32 random bytes, stored only as a SHA-256 hash (reuse `hashToken`), expire after 1 hour, and a new request replaces the old token
- Emails are only sent to accounts that have a password (GitHub-only accounts get nothing, same neutral response), with a 60 s cooldown per email
- New Resend email template `src/lib/email/templates/reset-password.ts`; link is `${APP_URL}/reset-password?token=...` (from `getAppUrl()`, never the Host header)
- Public `/reset-password` page checks the token server-side without consuming it: valid → new password + confirm form; missing/invalid/expired → message with a link back to `/forgot-password`
- `resetPassword` server action: Zod-validates the token and new password (same 8–72 char rules + passwords match as register), then in one transaction consumes the token (fails if already used or expired), saves the new bcrypt hash and sets `emailVerified` if it was `null`
- After a successful reset, revoke all of the user's refresh token families (`revokeAllUserTokens`) so other sessions are signed out, then redirect to `/sign-in` with a "Password updated, sign in with your new password" message
- `verifyEmailToken` ignores `password-reset:` tokens, and the reset flow ignores email verification tokens, so neither can be used for the other
- `npm run db:cleanup` also deletes the `password-reset:` tokens of deleted users
- `npm run build` passes; full flow verified in the browser (request, open link, reset, sign in with new password; old password fails; used/expired link shows the error)

## Notes

- Put the token logic in `src/lib/auth/password-reset.ts` (mirrors `email-verification.ts`), server actions in `src/actions/auth.ts`, Zod schemas in `src/lib/validations/auth.ts`.
- The link opens a page instead of an API route that consumes the token on GET: email link scanners that prefetch links would otherwise use up the token. It's only consumed when the form is submitted.
- Set `Referrer-Policy: no-referrer` on `/reset-password` so the token in the URL isn't leaked to other sites.
- `/forgot-password` and `/reset-password` are public and not in `AUTH_ROUTES`, so signed-in users who open a reset link aren't bounced to the dashboard.
- Marking the email verified on reset is safe: getting the link proves they own the address.
- `EMAIL_VERIFICATION_ENABLED` doesn't affect password reset. Until Resend has a verified domain, reset emails only arrive at the Resend account's own address, so test with that email.
- Rate limiting beyond the 60 s cooldown is still deferred (`context/fixes/auth-refresh-token-followups.md`).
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
