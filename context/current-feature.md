# Code Scan Quick Wins

## Status

Complete

## Goals

- Add a `limit` to `getPinnedItems` (`src/lib/db/items.ts`) via a `PINNED_ITEMS_LIMIT` constant, matching how `getRecentItems` takes a limit
- Add a `take` limit to the sidebar favorite collections query (`src/lib/db/collections.ts`)
- Add `src/app/dashboard/error.tsx` — client error boundary with a friendly message and a retry button calling `retry()`
- Fix formatting: missing space in `getPinnedItems =cache(` (`src/lib/db/items.ts:94`)
- Remove the `/* config options here */` placeholder comment from `next.config.ts`

## Notes

- Source: code-scanner audit — only Low findings with little to no risk are included
- No schema changes, no data-shape changes, no new dependencies
- Deferred (higher risk or larger scope): mock `currentUser` → DB user, collection summary counting, trimming item `content`, splitting `AppSidebar.tsx`, deleting `mock-data.ts`, `updatedAt` indexes (needs migration), seed password from env, shared `SYSTEM_TYPE_NAMES` refactor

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
