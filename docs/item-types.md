# Item Types

Reference for the 7 system item types in DevStash: what each one is for, how it looks, and which `Item` fields it uses.

Sources: `context/project-overview.md`, `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/seed-data.ts`, `src/lib/constants/item-types.ts`, `src/app/globals.css`, `src/lib/db/items.ts`, `src/components/dashboard/`.

> The research prompt points at `src/lib/constants.tsx`, which does not exist. The type constants live in `src/lib/constants/item-types.ts`.

---

## Overview

| Type    | Icon (Lucide) | Color     | Color name | Content type | Route             | Pro only |
| ------- | ------------- | --------- | ---------- | ------------ | ----------------- | :------: |
| snippet | `Code`        | `#3b82f6` | blue       | `TEXT`       | `/items/snippets` |    no    |
| prompt  | `Sparkles`    | `#8b5cf6` | purple     | `TEXT`       | `/items/prompts`  |    no    |
| command | `Terminal`    | `#f97316` | orange     | `TEXT`       | `/items/commands` |    no    |
| note    | `StickyNote`  | `#fde047` | yellow     | `TEXT`       | `/items/notes`    |    no    |
| file    | `File`        | `#6b7280` | gray       | `FILE`       | `/items/files`    |   yes    |
| image   | `Image`       | `#ec4899` | pink       | `FILE`       | `/items/images`   |   yes    |
| link    | `Link`        | `#10b981` | emerald    | `URL`        | `/items/links`    |    no    |

Order above is the display order (`SYSTEM_TYPE_ORDER`, from the key order of `ITEM_TYPE_ICONS`). Custom types sort after all system types.

---

## Per-type details

### Snippet

- **Purpose:** Reusable code: hooks, utilities, components, config files (e.g. a Dockerfile).
- **Icon / color:** `Code`, `#3b82f6` (blue)
- **Key fields:** `content` (the code), `language` (syntax highlighting, e.g. `typescript`, `dockerfile`), `description`
- **Seed examples:** "useDebounce & useLocalStorage hooks", "Next.js Dockerfile + GitHub Actions CI"

### Prompt

- **Purpose:** AI prompts, system messages and workflow templates. Seed prompts use `{{code}}` placeholders.
- **Icon / color:** `Sparkles`, `#8b5cf6` (purple)
- **Key fields:** `content` (the prompt text), `description`. `language` is not set.
- **Seed examples:** "Code review prompt", "Refactoring assistant"
- **Related Pro feature (planned):** AI prompt optimizer

### Command

- **Purpose:** Shell, git, Docker and npm commands, usually one line.
- **Icon / color:** `Terminal`, `#f97316` (orange)
- **Key fields:** `content` (the command), `language` (seed uses `bash`), `description`
- **Seed examples:** "Undo last commit but keep changes" (`git reset --soft HEAD~1`), "Find and kill process on a port"

### Note

- **Purpose:** Free-form Markdown notes: explanations, course notes, documentation.
- **Icon / color:** `StickyNote`, `#fde047` (yellow)
- **Key fields:** `content` (Markdown), `description`
- **Seed examples:** none. The demo data has no notes.

### File (Pro)

- **Purpose:** Uploaded documents and context files, stored in Cloudflare R2.
- **Icon / color:** `File`, `#6b7280` (gray)
- **Key fields:** `fileUrl` (R2 URL), `fileName` (original name), `fileSize` (bytes), `description`. `content` stays empty.
- **Seed examples:** none. File upload is not built yet.

### Image (Pro)

- **Purpose:** Uploaded images such as screenshots and diagrams, stored in Cloudflare R2.
- **Icon / color:** `Image`, `#ec4899` (pink)
- **Key fields:** same as File: `fileUrl`, `fileName`, `fileSize`, `description`
- **Seed examples:** none

### Link

- **Purpose:** Bookmarked URLs such as docs, tools and references.
- **Icon / color:** `Link`, `#10b981` (emerald)
- **Key fields:** `url`, `description`. `content` stays empty.
- **Seed examples:** "Docker documentation", "shadcn/ui", "Lucide icons"

---

## Text vs file vs URL

`Item.contentType` is the `ContentType` enum (`TEXT | FILE | URL`). It is stored on each item, not on `ItemType`. The seed works it out from the type name (`contentTypeFor` in `prisma/seed.ts`):

| Content type | Types                              | Field that holds the value         | Fields left empty                          |
| ------------ | ---------------------------------- | ---------------------------------- | ------------------------------------------ |
| `TEXT`       | snippet, prompt, command, note     | `content` (+ `language` for code)  | `fileUrl`, `fileName`, `fileSize`, `url`   |
| `FILE`       | file, image                        | `fileUrl`, `fileName`, `fileSize`  | `content`, `url`, `language`               |
| `URL`        | link                               | `url`                              | `content`, `fileUrl`, `fileName`, `fileSize` |

The schema does not enforce these rules. All of these fields are nullable, so the item create/update code has to validate them (with Zod, per the coding standards).

`language` is set only on code-like text types (snippet, command) in the seed data.

---

## Shared properties

Every item has these, whatever its type:

| Field         | Notes                                                       |
| ------------- | ----------------------------------------------------------- |
| `id`          | cuid                                                        |
| `title`       | required                                                    |
| `description` | optional, `Text`                                            |
| `isFavorite`  | default `false`                                             |
| `isPinned`    | default `false`; pinned items appear on the dashboard       |
| `createdAt` / `updatedAt` | timestamps                                      |
| `userId`      | owner; cascade delete with the user                         |
| `itemTypeId`  | FK to `ItemType`                                            |
| `tags`        | many-to-many with `Tag` (`"ItemTags"` relation)             |
| `collections` | many-to-many with `Collection` through `ItemCollection`     |

`ItemType` itself has `name`, `icon` (Lucide icon name as a string), `color` (hex), `isSystem` and an optional `userId`. System types have `isSystem: true` and `userId: null`. `@@unique([name, userId])` can't stop duplicate system types, because Postgres treats NULLs as distinct, so the seed does find-then-create/update instead of upsert.

---

## Display differences

### Styling tokens

Each type has a color token in `src/app/globals.css` (`--color-snippet` … `--color-link`, inside `@theme inline`), which gives Tailwind classes like `text-snippet` and `bg-snippet`. `src/lib/constants/item-types.ts` maps type names to:

| Constant                 | Classes (snippet example)                  | Used for                                            |
| ------------------------ | ------------------------------------------ | --------------------------------------------------- |
| `ITEM_TYPE_ICONS`        | `Code`                                     | Lucide icon component                               |
| `ITEM_TYPE_TEXT_COLORS`  | `text-snippet`                             | icon color                                          |
| `ITEM_TYPE_BG_COLORS`    | `bg-snippet/10`                            | icon tile background (`TypeIcon`)                   |
| `ITEM_TYPE_RING_COLORS`  | `ring-snippet/30 hover:ring-snippet/60`    | pinned item and collection card borders             |
| `ITEM_TYPE_DOT_COLORS`   | `bg-snippet`                               | sidebar collection dots (most-used type)            |
| `PRO_ITEM_TYPES`         | `file`, `image`                            | "PRO" badge in the sidebar                          |

Helpers: `getItemTypeHref("snippet")` → `/items/snippets`, `getItemTypeLabel("snippet")` → `Snippets`, `getSystemTypeOrder(name)` for sorting.

### Current UI

- **Icon tile** (`TypeIcon`): same layout for every type; only the icon and color change. Unknown or custom types render nothing.
- **Pinned item cards** (`PinnedItems`): border ring in the type color. The preview is `content ?? url ?? fileName` (`toDashboardItem` in `src/lib/db/items.ts`), shown in a monospace `<pre><code>` block that fades out at the bottom. Text, URL and file items all use this same block for now.
- **Recent collection cards:** border color from the collection's most-used type, plus a row of type icons.
- **Sidebar:** each type with its item count and link to `/items/<type>s`. File and Image show the "PRO" badge (hidden when the sidebar is collapsed to icons).

### Planned (from the project spec)

- Text types: Markdown editor; syntax highlighting using `language` (snippet, command).
- File and Image: file upload to R2; images would get a visual preview.
- Link: opens the external `url`.
- AI features (Pro): auto-tagging and summaries for all types, "Explain This Code" for snippets/commands, prompt optimizer for prompts.

---

## Gaps found

- No seed data for note, file or image, so those views will be empty in the demo account.
- `contentType` and type-specific fields are not checked against each other in the schema.
- Pro gating for file and image exists only as the sidebar badge; per the spec, it will be enforced before launch.
- Type colors are defined in three places: `prisma/seed-data.ts` (DB `color` column), `globals.css` tokens, and the class maps in `item-types.ts`. The UI uses the CSS tokens and ignores the DB `color`/`icon` columns, so custom types will need a different approach.
