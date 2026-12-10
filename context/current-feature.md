# Current Feature: Auth Phase 1 - NextAuth + GitHub Provider + Refresh Tokens

## Status

In Progress

## Goals

- NextAuth v5 (`next-auth@5`, not beta) and `@auth/prisma-adapter` installed
- Split config: edge-safe `src/auth.config.ts` (providers only) and full `src/auth.ts` (Prisma adapter, `session: { strategy: 'jwt' }`, `maxAge` 7 days)
- GitHub OAuth provider working with NextAuth's default sign-in page
- `src/app/api/auth/[...nextauth]/route.ts` exports handlers from `auth.ts`
- `src/proxy.ts` (`export const proxy = auth(...)`) protects `/dashboard/*` and redirects unauthenticated users to sign-in
- `src/types/next-auth.d.ts` extends `Session` (`user.id`, `error`) and `JWT` (`id`, `accessTokenExpires`, `refreshToken`, `error`)
- `RefreshToken` model added through the `add_refresh_tokens` migration, with `refreshTokens` relation on `User`
- 15-minute access window in the JWT, and a rotating single-use refresh token (hash stored in the DB, 7 days idle, 30 days absolute per family)
- Reuse detection with a 30 s grace window (racing requests get the same successor); reuse outside the window revokes the whole family
- Sign-out revokes the token family via `events.signOut`
- Proxy redirects to sign-in when `session.error === 'RefreshTokenError'`
- `npm run build` passes

## Notes

- Spec: `context/features/auth-phase-1-spec.md`
- Verify the latest Auth.js and Next.js 16 conventions with Context7 before writing code
- The Next.js 16 proxy always runs on Node.js, so `proxy.ts` imports `auth` from `@/auth` (the full config). Refresh must happen there or in route handlers/server actions, because server components can't write cookies
- `auth.config.ts` stays free of Prisma and Node crypto. All refresh logic lives in `auth.ts` callbacks and `src/lib/auth/` (`constants.ts`, `tokens.ts`, `refresh-tokens.ts`)
- Never expose `refreshToken` through the `session` callback
- Successor encryption uses AES-256-GCM with a key derived from `AUTH_SECRET` via HKDF. No new env vars (`AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`)
- GitHub OAuth Apps don't issue provider refresh tokens. This strategy refreshes the app's own session, not GitHub's token
- Don't set custom `pages.signIn` yet (that comes in phase 3)
- Schema changes go through `npx prisma migrate dev` only. Use the Neon `development` branch for verification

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
