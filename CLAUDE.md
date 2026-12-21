# DevStash

A developer knowledge hub for snippets, commands, prompts. notes, files, images, links and custom types.

## Context Files

Read the following to get the full context of the projects:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

## Commands

- `npm run dev` — start the dev server at http://localhost:3000
- `npm run build` — production build (also type-checks)
- `npm run start` — serve the production build
- `npm run lint` — ESLint (flat config in `eslint.config.mjs`, Next core-web-vitals + TypeScript rules)

- `npm test` — run Vitest unit tests once (`vitest.config.mts`)
- `npm run test:watch` — Vitest in watch mode
- `stripe listen --forward-to localhost:3000/api/webhooks/stripe` — forward Stripe test-mode webhooks locally (prints the `whsec_…` secret for `STRIPE_WEBHOOK_SECRET`)

Unit tests cover **server actions and utilities only** (`src/actions/**/*.test.ts`, `src/lib/**/*.test.ts`), never components. See the Testing section in @context/coding-standards.md.

## Neon Database (MCP)

When using the Neon MCP tools, always use these defaults unless I say otherwise:

- **Project:** `ai-devstash` (project_id: `square-silence-75214725`)
- **Branch:** `development` (branch_id: `br-purple-morning-bi9o5ikc`)

Rules:

- Always pass `project_id` and `branch_id` explicitly on every Neon MCP call. Never leave out `branch_id`, because then the tool uses the default branch, which is **production**.
- **Never** read from, write to, or change the `production` branch (`br-fancy-rain-bir21jxb`) unless I name production in my request.
- Even when I do name production, confirm with me before running any write, schema change or destructive operation there.
- Schema changes still go through `npx prisma migrate dev`, not direct SQL through the MCP.
