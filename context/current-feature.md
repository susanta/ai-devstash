# Current Feature: Auth Phase 3 - Sign In, Register & Sign Out UI

## Status

In Progress

## Goals

- Custom `/sign-in` page: email + password fields, "Sign in with GitHub" button, link to `/register`, form validation and error display (generic invalid-credentials message)
- `/sign-in?error=SessionExpired` shows "Your session has expired, please sign in again"
- Custom `/register` page: name, email, password, confirm password; validation (passwords match, email format); submits to `/api/auth/register`; shows field and server errors; redirects to `/sign-in` on success
- `pages.signIn: '/sign-in'` set in `auth.config.ts`
- Proxy: unauthenticated users go to `/sign-in?callbackUrl=<path>`; `RefreshTokenError` goes to `/sign-in?error=SessionExpired&callbackUrl=<path>`; `/sign-in` and `/register` are public, and signed-in users with a valid session are redirected from them to `/dashboard`
- Reusable avatar component: GitHub `image` when present, otherwise initials from name (e.g. "Susanta Paul" → "SP")
- Sidebar bottom shows the signed-in user's avatar, name and email from `auth()` (replacing the mock `currentUser`)
- Avatar click opens a dropdown with "Sign out"; the icon leads to `/profile`
- "Sign out" uses the `signOut()` server action (revokes the refresh token family via `events.signOut`) and redirects to `/sign-in`
- `refreshToken` is never read or passed to the client
- `npm run build` and `npm run lint` pass

## Notes

- Spec: `context/features/auth-phase-3-spec.md`
- Verify the latest Auth.js (`signIn`/`signOut` server actions, `AuthError`/`CredentialsSignin` handling) and shadcn/base-ui conventions with Context7 before writing code
- Coding standards: Server Actions for form submissions, Zod validation (reuse `signInSchema`/`registerSchema` from `src/lib/validations/auth.ts`), `{ success, data, error }` results, `'use client'` only where needed
- shadcn here is built on `@base-ui/react`. `avatar` is installed; `dropdown-menu` is not, so add it via the shadcn CLI. A `label`/form component may also be needed
- The sidebar `UserArea` (`src/components/layout/AppSidebar.tsx`) currently renders the mock `currentUser` from `mock-data.ts`, with a local `getInitials` and a Settings button
- Cache Components is enabled: `auth()` reads cookies, so components that call it must sit inside a `<Suspense>` boundary
- Spec ambiguities to settle at start:
  - "Dropdown on avatar click" vs "Clicking on the icon should go to /profile"
  - `/profile` page doesn't exist yet. Linking to it gives a 404 unless a placeholder is added
  - Testing step 4 says "top bar", but the requirement is the sidebar bottom
  - `getCurrentUser()` (dashboard data + sidebar collections) still returns the demo user. The spec only changes the sidebar user area
- Decisions (at start): avatar/name row opens a dropdown with "Profile" (`/profile`) and "Sign out"; add a minimal protected `/profile` placeholder (avatar, name, email from session) and include it in the proxy matcher; keep `getCurrentUser()` on demo data (switching to the session user is a separate feature); sidebar, not top bar
- **Deferred fix #1 (proxy matcher)** matters here: any page outside `/dashboard/*` that calls `auth()` (e.g. `/profile`, or `/sign-in` checking the session) can cause reuse-detection sign-outs until the matcher is widened. Keep `auth()` calls within proxy-matched routes, or bring that fix forward
- Keep auth commits on local `main`; don't push until asked (push after phase 3 when the user says)
- Deferred fixes tracked in `context/fixes/auth-refresh-token-followups.md`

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
