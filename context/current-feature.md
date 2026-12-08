# Current Feature

Seed Data — populate the dev database with a demo user, system item types, and sample collections and items for development and demos. Seeded and verified on the Neon dev branch: 1 user, 7 system item types, 5 collections, 18 items.

## Status

Completed

## Goals

- Demo user: `demo@devstash.io`, name "Demo User", password `12345678` hashed with bcryptjs (12 rounds), `isPro: false`, `emailVerified` set to the current date
- System item types (all `isSystem: true`): snippet, prompt, command, note, file, image, link (icons and colors per spec)
- 5 collections owned by the demo user, each with its items:
  - **React Patterns** — "Reusable React patterns and hooks": 3 TypeScript snippets (custom hooks, component patterns, utility functions)
  - **AI Workflows** — "AI prompts and workflow automations": 3 prompts (code review, documentation generation, refactoring assistance)
  - **DevOps** — "Infrastructure and deployment resources": 1 snippet (Docker/CI-CD config), 1 command (deployment script), 2 links (real documentation URLs)
  - **Terminal Commands** — "Useful shell commands for everyday development": 4 commands (git, Docker, process management, package manager)
  - **Design Resources** — "UI/UX resources and references": 4 links (real URLs: CSS/Tailwind references, component libraries, design systems, icon libraries)
- Link each item to its collection through `ItemCollection`
- Seed must be safe to re-run (no duplicate user, types, collections or items)

## Notes

- `prisma/seed.ts` was overwritten; seed data lives in `prisma/seed-data.ts` (single source of truth, also used by the test script)
- Run with `npm run db:seed` (Prisma 7 does not auto-seed after `migrate dev`, `migrate reset` or `migrate deploy`)
- Re-running is safe: system types are found-then-updated (Postgres treats NULL `userId` as distinct, so no compound-unique upsert), the demo user is upserted by email, and the demo user's collections and items are deleted and recreated — manual changes to the demo account are lost on re-seed
- Some items/collections are pinned or marked favorite so the dashboard sections have data
- `bcryptjs` added for password hashing (12 rounds)
- Uses the Prisma client singleton from `src/lib/prisma.ts`; env vars loaded with `dotenv`
- Verify with `npm run db:test` — fetches and prints the demo data and checks it against `prisma/seed-data.ts`; exits with code 1 on any failed check
- Spec: @context/features/seed-spec.md
- Related: @context/project-overview.md, @context/features/database-spec.md

## History

- Initial Next.js 16 + Tailwind v4 setup, boilerplate cleaned up
- Added project context docs (`CLAUDE.md`, `context/`)
- Dashboard UI Phase 1 — ShadCN init (button, input, kbd), `/dashboard` route with layout, dark mode default, top bar with search and new item/collection buttons (display only), sidebar/main placeholders (Completed)
- Dashboard UI Phase 2 — collapsible ShadCN sidebar (icon mode on desktop, drawer on mobile), item types with colored icons linking to `/items/TYPE`, favorite and recent collections, user avatar area, hamburger/panel toggle in top bar, type color theme tokens (Completed)
- Fix: sidebar icon colors — moved type color tokens into `@theme inline` (Completed)
- Dashboard UI Phase 3 — main area with 4 stats cards, recent collections grid, pinned item cards with content preview, 10 recent items list, type-colored card borders (Completed)
- Database Setup — Prisma 7 (`prisma-client` generator, `prisma.config.ts`, `@prisma/adapter-pg`) with Neon PostgreSQL, initial schema + NextAuth models via `init` migration, Prisma client singleton, idempotent seed for system item types, `scripts/test-db.ts` connection test (Completed)
- Seed Data — demo user (bcryptjs, 12 rounds), 7 system item types, 5 collections with 18 items (`prisma/seed.ts` + `prisma/seed-data.ts`), re-runnable seed, `scripts/test-db.ts` expanded to fetch, display and verify the demo data (Completed)
