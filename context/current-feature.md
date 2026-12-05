# Current Feature

Dashboard UI Phase 3 — main content area with stats cards, recent collections, pinned items and recent items (phase 3 of 3).

## Status

Completed

## Goals

- The main area to the right of the sidebar
- Recent collections
- Pinned items
- 10 recent items
- 4 stats cards at the top: number of items, collections, favorite items and favorite collections (not in screenshot)

## Notes

- Use data from `src/lib/mock-data.ts`, imported directly until the database is implemented
- Spec: @context/features/dashboard-phase-3-spec.md
- Visual reference: @context/screenshots/dashboard-ui-main.png
- Related: @context/project-overview.md, @context/features/dashboard-phase-1-spec.md, @context/features/dashboard-phase-2-spec.md

## History

- Initial Next.js 16 + Tailwind v4 setup, boilerplate cleaned up
- Added project context docs (`CLAUDE.md`, `context/`)
- Dashboard UI Phase 1 — ShadCN init (button, input, kbd), `/dashboard` route with layout, dark mode default, top bar with search and new item/collection buttons (display only), sidebar/main placeholders (Completed)
- Dashboard UI Phase 2 — collapsible ShadCN sidebar (icon mode on desktop, drawer on mobile), item types with colored icons linking to `/items/TYPE`, favorite and recent collections, user avatar area, hamburger/panel toggle in top bar, type color theme tokens (Completed)
- Fix: sidebar icon colors — moved type color tokens into `@theme inline` (Completed)
- Dashboard UI Phase 3 — main area with 4 stats cards, recent collections grid, pinned item cards with content preview, 10 recent items list, type-colored card borders (Completed)
