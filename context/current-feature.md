# Current Feature

Stats & Sidebar — show dashboard stats from the database and replace the mock sidebar item types and collections with real data from the Neon database via Prisma.

## Status

Completed

## Goals

- Display stats from database data, keeping the current design/layout
- Display item types in the sidebar with their icons, linking to `/items/[typename]`
- Add a "View all collections" link under the sidebar collections list that goes to `/collections`
- Keep the star icons for favorite collections; for recent collections, show a colored circle based on the most-used item type in each collection
- Add the database functions to `src/lib/db/items.ts` (use `src/lib/db/collections.ts` for reference)

## Notes

- Stats cards and summary line already read from the database (`getItemStats`, `getCollectionStats`); no change needed
- `getSidebarItemTypes` in `src/lib/db/items.ts` — system types (plus the user's custom types) with per-type item counts via `groupBy`, in the system type order from `ITEM_TYPE_ICONS`
- `getSidebarCollections` in `src/lib/db/collections.ts` — favorites (by name) and the 5 most recent non-favorite collections; shares a select/mapper with `getRecentCollections`
- Recent collections show a colored dot (`ITEM_TYPE_DOT_COLORS`) from the most-used type; gray when empty. Favorites keep the star
- PRO badge on file/image types comes from `PRO_ITEM_TYPES` (not stored in the DB)
- "View all collections" link to `/collections` (route not built yet)
- Sidebar types and collections stream in `<Suspense>` with skeletons; empty collection groups are hidden
- Removed unused mock collection helpers from `src/lib/dashboard.ts`
- Out of scope: the sidebar user area and the "Welcome back" name still use the mock `currentUser`
- Verified on the dev DB: snippet 4, prompt 3, command 5, link 6 (18 total); 2 favorites, 3 recents (link, command, link dots)
- No auth yet — use `getCurrentUser()` from `src/lib/db/users.ts` (seeded demo user)
- Spec: @context/features/stats-sidebar-spec.md
- Reference: @src/lib/db/collections.ts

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
