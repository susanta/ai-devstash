# Current Feature: Add Pro Badge to Sidebar

Add a PRO badge to the File and Image item types in the sidebar.

## Status

In Progress

## Goals

- Show a PRO badge next to the File and Image types in the sidebar
- Use the ShadCN UI `Badge` component
- Keep the badge clean and subtle
- Show the text "PRO" in all uppercase

## Notes

- A basic version already exists: [AppSidebar.tsx:76-80](src/components/layout/AppSidebar.tsx#L76-L80) renders an outline `Badge` reading "PRO" when the type is in `PRO_ITEM_TYPES` (`src/lib/constants/item-types.ts`). This feature is mainly about refining how it looks
- Which types are Pro comes from the hard-coded `PRO_ITEM_TYPES` set (`file`, `image`), not from the database
- The badge must not clash with the item count (`SidebarMenuBadge`) on the right, and must stay hidden when the sidebar collapses to icon mode
- Out of scope: the user-area PRO badge (`currentUser.isPro`, still mock data)
- Spec: @context/features/add-pro-badge-sidebar.md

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
