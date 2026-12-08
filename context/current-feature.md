# Current Feature

Dashboard Collections — replace the mock collection data in the dashboard main area with real collections from the Neon database via Prisma.

## Status

Completed

## Goals

- Create `src/lib/db/collections.ts` with the collection data-fetching functions
- Fetch collections directly in the dashboard server component (no API route, no client fetching)
- Show up to 6 recent collection cards, keeping the current card design and layout
- Card border color comes from the most-used item type in that collection
- Show small icons for every item type present in the collection
- Update the stats cards and summary line to use database counts instead of mock data (collections and items)

## Notes

- Out of scope: the pinned and recent item lists stay on mock data for now — that comes later
- The sidebar still uses mock collections (spec covers the main area only)
- No auth yet — `src/lib/db/users.ts` `getCurrentUser()` returns the seeded demo user (`demo@devstash.io`) until NextAuth is set up; it calls `connection()` so it only runs per request, never during build
- Data functions: `src/lib/db/collections.ts` (`getRecentCollections`, `getCollectionStats`) and `src/lib/db/items.ts` (`getItemStats`), wrapped in `React.cache` so repeated calls in one request share a result
- Collections are ordered by `updatedAt` desc; item types are ranked by usage (ties alphabetical) — the first sets the card border color
- Cache Components is enabled, so DB-backed parts (summary line, stats cards, collections) render inside `<Suspense>` with skeleton fallbacks; `/dashboard` builds as Partial Prerender
- Mock `getDashboardStats` removed from `src/lib/dashboard.ts` (no longer used)
- The seed has 5 collections, so the grid shows 5 cards (up to 6 when more exist)
- Spec: @context/features/dashboard-collections-spec.md
- Visual reference: @context/screenshots/dashboard-ui-main.png
- Related: @context/features/dashboard-phase-3-spec.md, @context/features/seed-spec.md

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
