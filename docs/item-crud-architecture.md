# Item CRUD Architecture

A design for one CRUD system that serves all 7 item types (snippet, prompt, command, note, file, image, link):

- **Mutations** (create, update, delete, favorite, pin) in one server action file: `src/actions/items.ts`
- **Queries** in `src/lib/db/items.ts`, called directly from server components
- **One dynamic route**, `/items/[type]`, rendered by shared components that adapt to the type

Sources: `context/project-overview.md`, `context/coding-standards.md`, `docs/item-types.md`, `prisma/schema.prisma`, `src/lib/constants/item-types.ts`, and the code already in `src/lib/db/`, `src/actions/` and `src/app/`.

> The research prompt lists `docs/content-types.md` and `src/lib/constants.tsx`. Neither exists. The matching files are `docs/item-types.md` and `src/lib/constants/item-types.ts`.

---

## 1. Principles

1. **Actions don't know about item types beyond their content type.** An action reads the type from the database, takes its content type (`TEXT | FILE | URL`) from that, validates against that content type's schema and saves. It never branches on `snippet` vs `prompt`.
2. **Type-specific behavior lives in components**, driven by one config map. Examples: snippets and commands get a language picker; notes get a Markdown preview; images get a thumbnail.
3. **The server decides the content type.** The client sends a type id; the server looks up the type and derives `contentType`. A client can't save a link with a `fileUrl`.
4. **Every query and mutation is scoped to the signed-in user** (`where: { id, userId }`). The `userId` comes from `auth()`, never from form data.
5. **Follow existing patterns:** `cache()`-wrapped query functions with explicit `select`s (as in `src/lib/db/items.ts`), actions returning `{ success, data, error }` with Zod `safeParse` and try/catch (as in `src/actions/profile.ts`), Suspense + skeletons around streamed data (as in `src/app/dashboard/page.tsx`).

---

## 2. File structure

New files are marked **new**; changed files are marked **edit**.

```
src/
├── app/
│   └── items/
│       ├── layout.tsx                 new   AppShell wrapper (same as dashboard/profile)
│       └── [type]/
│           ├── page.tsx               new   list page for one type + drawer via ?item=<id>
│           ├── loading.tsx            new   optional; Suspense skeletons may be enough
│           └── not-found.tsx          new   unknown type slug
├── actions/
│   └── items.ts                       new   createItem, updateItem, deleteItem,
│                                            toggleItemFavorite, toggleItemPin
├── lib/
│   ├── db/
│   │   └── items.ts                   edit  + getItemTypeBySlug, getItemsByType, getItemById
│   ├── validations/
│   │   └── items.ts                   new   Zod schemas: shared base + one per content type
│   ├── auth/
│   │   └── session.ts                 new   requireUserId() (shared by all actions/pages)
│   └── constants/
│       └── item-types.ts              edit  + ITEM_TYPE_CONFIG, getItemTypeNameFromSlug
├── components/
│   └── items/                         new folder (see section 5)
│       ├── ItemsHeader.tsx
│       ├── ItemList.tsx
│       ├── ItemCard.tsx
│       ├── ItemPreview.tsx
│       ├── previews/  CodePreview, MarkdownPreview, LinkPreview, FilePreview, ImagePreview
│       ├── ItemDrawer.tsx
│       ├── ItemDetail.tsx
│       ├── ItemForm.tsx
│       ├── fields/   TextContentField, LanguageSelect, UrlField, FileUploadField, TagInput
│       ├── ItemActions.tsx
│       └── DeleteItemDialog.tsx
└── app/api/upload/route.ts            later  R2 upload for file/image (API route per standards)
```

Why this split:

| Layer                     | Runs in                     | Called by                         | Rule from the coding standards                         |
| ------------------------- | --------------------------- | --------------------------------- | ------------------------------------------------------ |
| `src/lib/db/items.ts`     | server only                 | server components                 | "Server components fetch directly with Prisma"         |
| `src/actions/items.ts`    | server (`"use server"`)     | client forms and buttons          | "Client components use Server Actions"                 |
| `src/lib/validations/items.ts` | both                   | actions (authoritative), forms (instant feedback) | "Validate all inputs with Zod"   |
| `src/app/api/upload/route.ts` | server                  | `FileUploadField`                 | API routes for "file uploads with progress tracking"   |

---

## 3. Routing: `/items/[type]`

### URL → type

URLs use the plural slug that the sidebar already links to: `getItemTypeHref("snippet")` → `/items/snippets`. The page reverses it:

```ts
// src/lib/constants/item-types.ts
export function getItemTypeNameFromSlug(slug: string): string | null {
  return slug.endsWith("s") ? slug.slice(0, -1) : null;
}
```

```ts
// src/lib/db/items.ts
/** A system type or one of the user's custom types, looked up by URL slug. */
export const getItemTypeBySlug = cache(async (userId: string, slug: string) => {
  const name = getItemTypeNameFromSlug(slug);
  if (!name) return null;
  return prisma.itemType.findFirst({
    where: { name, OR: [{ isSystem: true }, { userId }] },
    select: { id: true, name: true, isSystem: true },
  });
});
```

The database is the source of truth for which types exist, so custom types (planned for Pro) need no routing changes. An unknown slug calls `notFound()`.

> Custom type names that already end in "s" or have irregular plurals (e.g. "class" → "classs") will need a stored `slug` column on `ItemType`. That's a schema change for the custom types feature, not this one.

### Page flow

```
/items/snippets?item=clx123
        │
        ▼
src/proxy.ts ── /items is in PROTECTED_PATH_PREFIXES → redirects to /sign-in if signed out
        │
        ▼
app/items/layout.tsx ── <AppShell> (top bar + sidebar)
        │
        ▼
app/items/[type]/page.tsx
  ├─ <Suspense fallback={<ItemsHeaderSkeleton/>}>   ItemsSection
  │      requireUserId() → getItemTypeBySlug() → notFound() if null
  │      getItemsByType(userId, type.id)
  │      → <ItemsHeader type count/>  <ItemList items type/>
  └─ <Suspense fallback={null}>                      ItemDrawerSection
         searchParams.item ? getItemById(userId, id) : null
         → <ItemDrawer item type/>   (closed if no item / not found)
```

Notes:

- **`cacheComponents: true`** is on in `next.config.ts`. `params`, `searchParams` and `auth()` are request data, so they must be read inside `<Suspense>` boundaries, as the profile page already does. The page component itself only renders the shell and Suspense boundaries.
- **The drawer is driven by a search param** (`?item=<id>`, `?new=1` for create). The data still loads on the server, the URL can be shared and bookmarked, the back button closes the drawer, and no client-side fetching is needed. This matches the spec's "slide-in drawer for item editing" without a second route.
- **Sorting and pagination** go in search params as well (`?sort=updated`), which `getItemsByType` accepts as options. Pinned items sort first (spec: "Pin items to top").
- **Dashboard links:** pinned and recent item cards on `/dashboard` can link to `/items/<slug>?item=<id>` so they open the same drawer.

### Queries to add to `src/lib/db/items.ts`

| Function                                   | Returns                                       | Notes                                                       |
| ------------------------------------------ | --------------------------------------------- | ----------------------------------------------------------- |
| `getItemTypeBySlug(userId, slug)`          | `{ id, name, isSystem } \| null`              | see above                                                   |
| `getItemsByType(userId, itemTypeId, opts)` | `ItemListEntry[]`                             | `orderBy: [{ isPinned: "desc" }, ...newestFirst]`, `take`    |
| `getItemById(userId, id)`                  | `ItemDetail \| null`                          | `findFirst({ where: { id, userId } })`; includes tags and collections |
| `getUserCollectionOptions(userId)` (in `collections.ts`) | `{ id, name }[]`                | for the collection picker in `ItemForm`                     |

`ItemListEntry` can reuse `DashboardItem` plus `contentType`, `language` and `url`, so previews can choose a renderer. `ItemDetail` returns every type-relevant column; the components decide which to show.

---

## 4. Mutations: `src/actions/items.ts`

### API

```ts
"use server";

export type ActionResult<T = undefined> =
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };

export async function createItem(prev: ActionResult<{ id: string }>, formData: FormData): Promise<ActionResult<{ id: string }>>;
export async function updateItem(prev: ActionResult, formData: FormData): Promise<ActionResult>;
export async function deleteItem(id: string): Promise<ActionResult>;
export async function toggleItemFavorite(id: string): Promise<ActionResult<{ isFavorite: boolean }>>;
export async function toggleItemPin(id: string): Promise<ActionResult<{ isPinned: boolean }>>;
```

`createItem` and `updateItem` take `FormData` so `ItemForm` can use `useActionState`, as `ChangePasswordForm` does. The small actions take an id and are called from buttons.

### `createItem` flow (`updateItem` is the same plus an ownership check)

```
1. userId = await requireUserId()                 → "You need to be signed in" if missing
2. type  = itemType lookup by itemTypeId          → must be system or owned by userId
3. contentType = getContentType(type)             → TEXT | FILE | URL (server-side)
4. parsed = itemSchemaFor(contentType).safeParse(fields)   → fieldErrors on failure
5. (later) Pro / free-tier limits                 → isPro check for FILE, 50-item cap
6. collectionIds ⊆ user's collections             → reject ids the user doesn't own
7. prisma.item.create({
     data: { ...parsed.data, contentType, userId, itemTypeId,
             tags: { connectOrCreate: tags.map(name => ({ where: { name }, create: { name } })) },
             collections: { create: collectionIds.map(collectionId => ({ collectionId })) } } })
8. revalidatePath(getItemTypeHref(type.name)); revalidatePath("/dashboard")
9. return { success: true, data: { id } }
```

Wrap steps 2–8 in try/catch, log, and return a generic error, as `profile.ts` does.

- **Update:** load with `findFirst({ where: { id, userId } })` first and return "not found" if missing. Don't allow changing `itemTypeId` to a type with a different content type; changing between text types (note → snippet) is fine. Replace tags with `set: []` + `connectOrCreate`; replace collections by deleting the item's `ItemCollection` rows and creating the new ones in the same `$transaction`.
- **Delete:** `deleteMany({ where: { id, userId } })` and check `count === 1`. `ItemCollection` rows cascade. For FILE items, also delete the R2 object (once uploads exist).
- **Favorite / pin:** read the current flag with `findFirst({ where: { id, userId } })`, then write the opposite. Client buttons update optimistically with `useOptimistic`.

### Where content type comes from

The schema stores `contentType` on `Item`, not on `ItemType`. Add one mapping for system types next to the other type constants, and use it in both the action and the seed (`contentTypeFor` in `prisma/seed.ts` does the same thing today):

```ts
// src/lib/constants/item-types.ts
export const ITEM_TYPE_CONTENT_TYPES: Record<string, "TEXT" | "FILE" | "URL"> = {
  snippet: "TEXT", prompt: "TEXT", command: "TEXT", note: "TEXT",
  file: "FILE", image: "FILE", link: "URL",
};
```

Custom types (future) will need a `contentType` column on `ItemType` (schema change via `prisma migrate dev`).

### Validation: `src/lib/validations/items.ts`

One base schema plus one extension per **content type**. There are 3 shapes, not 7:

```ts
const itemBaseSchema = z.object({
  itemTypeId: z.string().min(1),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).default([]),
  collectionIds: z.array(z.string()).max(50).default([]),
});

export const textItemSchema = itemBaseSchema.extend({
  content: z.string().min(1).max(100_000),
  language: z.string().max(40).optional(),
});
export const urlItemSchema = itemBaseSchema.extend({ url: z.url() });
export const fileItemSchema = itemBaseSchema.extend({
  fileUrl: z.url(), fileName: z.string().min(1).max(255), fileSize: z.number().int().positive(),
});

export function itemSchemaFor(contentType: "TEXT" | "FILE" | "URL") { /* switch */ }
```

Fields not in the chosen schema are dropped, so a TEXT item never gets a `url` or `fileUrl`. `ItemForm` uses the same schema for instant feedback; the action's parse is the one that counts.

Limit `url` to `http:`/`https:` so `LinkPreview` never renders a `javascript:` link.

### Shared auth helper

`src/actions/profile.ts` has a private `getSessionUserId()`. Item actions and pages need the same thing, so move it to `src/lib/auth/session.ts` as `requireUserId()` (returns the id or `null`) and import it in both places.

> **Note:** `getCurrentUser()` in `src/lib/db/users.ts` still returns the **demo user**, and the dashboard and sidebar use it. The items pages must use the session user, or users will see the demo account's items. Switching the dashboard over is a separate fix, but it should happen before or with this feature so `/dashboard` and `/items/*` show the same data.

---

## 5. Components (`src/components/items/`)

All type-specific behavior lives here. The components read one config map instead of scattering `if (type === "snippet")` checks:

```ts
// src/lib/constants/item-types.ts
export interface ItemTypeConfig {
  contentType: "TEXT" | "FILE" | "URL";
  preview: "code" | "markdown" | "link" | "file" | "image";
  showLanguage: boolean;      // language picker + syntax highlighting
  contentLabel: string;       // "Code", "Prompt", "Command", "Note"
  pro: boolean;
}

export const ITEM_TYPE_CONFIG: Record<string, ItemTypeConfig> = {
  snippet: { contentType: "TEXT", preview: "code",     showLanguage: true,  contentLabel: "Code",    pro: false },
  prompt:  { contentType: "TEXT", preview: "markdown", showLanguage: false, contentLabel: "Prompt",  pro: false },
  command: { contentType: "TEXT", preview: "code",     showLanguage: true,  contentLabel: "Command", pro: false },
  note:    { contentType: "TEXT", preview: "markdown", showLanguage: false, contentLabel: "Note",    pro: false },
  file:    { contentType: "FILE", preview: "file",     showLanguage: false, contentLabel: "File",    pro: true  },
  image:   { contentType: "FILE", preview: "image",    showLanguage: false, contentLabel: "Image",   pro: true  },
  link:    { contentType: "URL",  preview: "link",     showLanguage: false, contentLabel: "URL",     pro: false },
};
```

`ITEM_TYPE_CONTENT_TYPES` and `PRO_ITEM_TYPES` can then be derived from this map, so the facts are kept in one place.

### Responsibilities

| Component            | Kind    | Job                                                                                         |
| -------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `ItemsHeader`        | server  | Type icon (`TypeIcon`), label (`getItemTypeLabel`), item count, "New <type>" link (`?new=1`) |
| `ItemList`           | server  | Grid/list of `ItemCard`s; empty state per type; skeleton export                              |
| `ItemCard`           | server  | Title, description, `TagList`, type ring color, `ItemPreview`; links to `?item=<id>`; holds `ItemActions` |
| `ItemPreview`        | server  | Picks a renderer from `ITEM_TYPE_CONFIG[type].preview`; the only switch on type for display  |
| `previews/*`         | server  | `CodePreview` (monospace + language, highlighting later), `MarkdownPreview`, `LinkPreview` (hostname, opens in new tab with `rel="noopener noreferrer"`), `FilePreview` (name + size), `ImagePreview` (thumbnail) |
| `ItemActions`        | client  | Favorite / pin toggles (`useOptimistic` + actions), copy-to-clipboard for text types, overflow menu with Edit and Delete |
| `ItemDrawer`         | client  | shadcn `Sheet` opened when the URL has `?item=` or `?new=1`; closing removes the param with `router.replace`; shows `ItemDetail` or `ItemForm` |
| `ItemDetail`         | server  | Read view: full content through the same preview renderers, tags, collections the item belongs to, dates |
| `ItemForm`           | client  | One form for create and edit. `useActionState(createItem \| updateItem)`; shared fields (title, description, tags, collections) plus `ContentFields` chosen by content type; field errors inline, success/failure toast via sonner |
| `fields/TextContentField` | client | Textarea (Markdown editor later); label from `contentLabel`                                 |
| `fields/LanguageSelect`   | client | Shown when `showLanguage` is true                                                         |
| `fields/UrlField`         | client | URL input                                                                                 |
| `fields/FileUploadField`  | client | Uploads to `/api/upload`, then fills hidden `fileUrl`/`fileName`/`fileSize` inputs        |
| `fields/TagInput`         | client | Comma/enter-separated tags, posted as repeated `tags` fields                              |
| `DeleteItemDialog`   | client  | shadcn `alert-dialog` confirmation, calls `deleteItem`, toast, closes the drawer           |

Existing components to reuse: `TypeIcon` and `TagList` (now in `src/components/dashboard/`; they could move to `components/shared/` when items start using them), `SectionHeader`, `Card`, `Skeleton`, `Badge`, `alert-dialog`, `sheet`, `sonner`.

shadcn components to add: `textarea`, `select` (language, collections) and possibly `toggle`.

### Example: how one form serves all types

```
ItemForm (type = "link")
├── TitleField, DescriptionField          ← shared
├── ContentFields
│     config.contentType === "URL"  → <UrlField/>
│     config.contentType === "FILE" → <FileUploadField accept={type === "image" ? "image/*" : undefined}/>
│     config.contentType === "TEXT" → <TextContentField label={config.contentLabel}/>
│                                      {config.showLanguage && <LanguageSelect/>}
├── TagInput, CollectionSelect            ← shared
└── hidden itemTypeId (+ id when editing)
```

The action receives the same FormData shape for every type and never needs to know which form branch produced it.

---

## 6. Free and Pro limits (hook points only)

The spec says all users get every feature during development, with Pro gating turned on before launch. Leave the checks in one place: step 5 of `createItem`.

- FILE content type → requires `getUserIsPro(userId)` (already in `src/lib/db/users.ts`).
- Free tier: 50 items total → `getItemStats(userId).totalItems < 50`.
- The UI mirrors this (disabled "New file" button with the PRO badge), but the action is what enforces it.

---

## 7. Open questions and risks

- **Tags are global.** `Tag.name` is `@unique` with no `userId`, so all users share tag rows. `connectOrCreate` works, but any future "all tags" list must go through the user's items (`where: { items: { some: { userId } } }`), or one user's tags will show up for everyone.
- **Demo user vs session user**: see section 4. This needs a decision before items go live.
- **Slug pluralization** for custom types: see section 3.
- **Content type for custom types** needs a column on `ItemType`.
- **Rate limiting:** item mutations have no rate limits. The existing `checkRateLimit` in `src/lib/rate-limit.ts` can be added if abuse is a concern; the free-tier item cap covers most of it.
- **Out of scope here:** R2 upload route, Markdown editor, syntax highlighting, search, collections CRUD. Each fits into the slots above without changing actions or routing.

---

## 8. Suggested build order

1. `requireUserId()` helper; `ITEM_TYPE_CONFIG` and slug helper in constants.
2. `getItemTypeBySlug`, `getItemsByType`; `/items/[type]` list page with `ItemsHeader`, `ItemList`, `ItemCard`, `ItemPreview` (read-only).
3. `getItemById` + `ItemDrawer`/`ItemDetail` via `?item=`.
4. Zod schemas + `createItem`/`updateItem` + `ItemForm` for TEXT and URL types.
5. `deleteItem`, `toggleItemFavorite`, `toggleItemPin` + `ItemActions`, `DeleteItemDialog`.
6. FILE types: `/api/upload` to R2 + `FileUploadField` (separate feature).
