# Current Feature

Database Setup — Prisma 7 ORM with Neon PostgreSQL (serverless), initial schema, NextAuth models and migrations.

## Status

Completed

## Goals

- Install and configure Prisma 7 (follow the Prisma 7 upgrade guide; it has breaking changes)
- Connect to Neon PostgreSQL (serverless) via `DATABASE_URL` (development branch)
- Create the initial schema from the data models in `context/project-overview.md` (User, Item, ItemType, Collection, ItemCollection, Tag)
- Include NextAuth models (Account, Session, VerificationToken)
- Add appropriate indexes and cascade deletes
- Create the initial migration with `prisma migrate dev` (never `db push`)
- Add a Prisma client singleton at `src/lib/prisma.ts`

## Notes

- `DATABASE_URL` points to the Neon development branch; a separate production branch uses `prisma migrate deploy`
- ALWAYS create migrations — never push schema changes directly unless specified
- The schema will evolve; this is the starting point
- Prisma 7 upgrade guide: https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7
- Prisma quickstart: https://www.prisma.io/docs/getting-started/prisma-orm/quickstart/prisma-postgres
- Spec: @context/features/database-spec.md
- Related: @context/project-overview.md, @context/coding-standards.md

## History

- Initial Next.js 16 + Tailwind v4 setup, boilerplate cleaned up
- Added project context docs (`CLAUDE.md`, `context/`)
- Dashboard UI Phase 1 — ShadCN init (button, input, kbd), `/dashboard` route with layout, dark mode default, top bar with search and new item/collection buttons (display only), sidebar/main placeholders (Completed)
- Dashboard UI Phase 2 — collapsible ShadCN sidebar (icon mode on desktop, drawer on mobile), item types with colored icons linking to `/items/TYPE`, favorite and recent collections, user avatar area, hamburger/panel toggle in top bar, type color theme tokens (Completed)
- Fix: sidebar icon colors — moved type color tokens into `@theme inline` (Completed)
- Dashboard UI Phase 3 — main area with 4 stats cards, recent collections grid, pinned item cards with content preview, 10 recent items list, type-colored card borders (Completed)
- Database Setup — Prisma 7 (`prisma-client` generator, `prisma.config.ts`, `@prisma/adapter-pg`) with Neon PostgreSQL, initial schema + NextAuth models via `init` migration, Prisma client singleton, idempotent seed for system item types, `scripts/test-db.ts` connection test (Completed)
