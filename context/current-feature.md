# Current Feature: Auth Phase 2 - Email/Password Credentials Provider

## Status

In Progress

## Goals

- `password` field on `User` (already exists in the schema, so no migration expected; verify)
- `auth.config.ts` has a Credentials provider placeholder (`authorize: () => null`) alongside GitHub
- `auth.ts` overrides the Credentials provider: Zod-validated input, `bcrypt.compare`, returns `{ id, name, email, image }` only (never the hash)
- Same generic failure (`null`) for unknown email, wrong password, and GitHub-only users with no `password` (never throws)
- `POST /api/auth/register` accepts `name`, `email`, `password`, `confirmPassword`; validates with Zod (passwords match, email format), rejects existing users, hashes with bcryptjs, creates the user, returns a success/error JSON response with proper status codes
- Registration does not sign the user in or issue any tokens
- Credentials sign-ins go through the phase 1 refresh token flow (the `jwt` callback issues the refresh token; no token logic in `authorize`)
- GitHub OAuth still works
- `npm run build` and `npm run lint` pass

## Notes

- Spec: `context/features/auth-phase-2-spec.md`
- Verify the latest Auth.js Credentials provider conventions with Context7 before writing code
- bcryptjs is already installed. The seed uses 12 rounds, so use the same
- Zod is not installed yet. Coding standards require Zod validation, so add it
- Split pattern: placeholder in `auth.config.ts` (edge-safe, no bcrypt/Prisma), real `authorize` in `auth.ts`
- Credentials provider requires `session: { strategy: 'jwt' }`, which phase 1 already sets
- Future password change/reset must call `revokeAllUserTokens(userId)`
- Keep auth commits on local `main`; don't push until asked
- Deferred fixes tracked in `context/fixes/auth-refresh-token-followups.md` (after phase 3)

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
