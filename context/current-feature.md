# Current Feature

Dashboard Items — replace the mock pinned and recent items in the dashboard main area with real items from the Neon database via Prisma.

## Status

Completed

## Goals

- Add item data-fetching functions to `src/lib/db/items.ts` (pinned items, recent items)
- Fetch items directly in the dashboard server component (no API route, no client fetching)
- **Pinned items:** cards for the user's pinned items; if there are none, the section is not rendered at all
- **Recent items:** list of the 10 most recent items
- Item card icon and border color come from the item's type
- Keep everything currently shown: type icon, title, description, content/URL preview (pinned cards), favorite star, tags and date
- Keep the current design and layout
- Keep the stats display (stats cards and summary line) on database counts

## Notes

- `src/lib/db/items.ts` extended with `getPinnedItems` and `getRecentItems` (`getItemStats` unchanged); both return a `DashboardItem` with type name, tags and a `preview` (content, URL or file name)
- Items are ordered by `updatedAt` desc with `id` as a tiebreaker, so items saved in the same instant keep a stable order
- No auth yet — uses `getCurrentUser()` from `src/lib/db/users.ts` (seeded demo user)
- Pinned and recent items render inside `<Suspense>` with skeleton fallbacks (Cache Components); `/dashboard` still builds as Partial Prerender
- Pinned section returns nothing when there are no pinned items; recent items shows "No items yet." when empty
- The seed has no tags yet, so tag lists render empty until tags are added
- Verified on the dev DB: 3 pinned items, 10 recent items, stats and collections unchanged
- Removed unused mock item helpers (`getPinnedItems`, `getRecentItems`, `getItemTypeById`) from `src/lib/dashboard.ts`; `formatShortDate` now accepts a `Date`. The sidebar still uses mock data and is out of scope
- Spec: @context/features/dashboard-items-spec.md
- Visual reference: @context/screenshots/dashboard-ui-main.png
- Related: @context/features/dashboard-collections-spec.md, @context/features/dashboard-phase-3-spec.md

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
