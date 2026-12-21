# Stripe Integration Plan: DevStash Pro

> Plan for adding Stripe subscriptions to DevStash Pro: **$8/month** or **$72/year**.
> Researched 2026-12-21 against the codebase on `main` (Next.js 16.4.6, NextAuth `5.0.0-beta.32`, Prisma 7, Zod 4) and current Stripe docs (API version `2026-12-16.endive`).
> This is documentation only. No code has been changed.

---

## Contents

1. [Summary](#1-summary)
2. [Current state analysis](#2-current-state-analysis)
3. [Feature gating analysis](#3-feature-gating-analysis)
4. [API, action and env patterns to follow](#4-api-action-and-env-patterns-to-follow)
5. [Architecture](#5-architecture)
6. [Files to create](#6-files-to-create)
7. [Files to modify](#7-files-to-modify)
8. [Stripe Dashboard setup](#8-stripe-dashboard-setup)
9. [Testing checklist](#9-testing-checklist)
10. [Implementation order](#10-implementation-order)
11. [Open decisions](#11-open-decisions)

---

## 1. Summary

The groundwork is already in place:

- **Schema:** `User` already has `isPro`, `stripeCustomerId` and `stripeSubscriptionId`. **No migration is needed** for the core flow.
- **Env:** `.env.example` already lists `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_YEARLY`.
- **Prices and limits:** `src/lib/pricing.ts` holds `PRO_PRICE_MONTHLY`, `PRO_PRICE_YEARLY`, `FREE_ITEM_LIMIT = 50`, `FREE_COLLECTION_LIMIT = 3` and `BILLING_PERIODS`.
- **Reading Pro status:** `getUserIsPro(userId)` in `src/lib/db/users.ts` already reads `isPro` from the database, and the sidebar uses it for the "PRO" badge.

What's missing, at a glance:

- **Integration:** the `stripe` package, a Stripe client, Checkout and Billing Portal server actions, and a webhook route that keeps `isPro` in sync.
- **Session:** `isPro` added to the session through the JWT callback, using the workaround from the research brief.
- **Gating:** free-tier checks in `createItem`, `createCollection` and `POST /api/upload`, behind an env flag. Per the project spec, all features stay open during development.
- **UI:** a Billing section on `/settings`, and the homepage "Upgrade to Pro" link pointed at it.
- **Account deletion:** cancel the Stripe subscription when an account is deleted.

The design uses **hosted Stripe Checkout** and the **Stripe Billing Portal**, so no card fields live in the app and `STRIPE_PUBLISHABLE_KEY` isn't needed.

---

## 2. Current state analysis

### 2.1 User model (`prisma/schema.prisma`)

```prisma
model User {
  id                   String    @id @default(cuid())
  email                String    @unique
  emailVerified        DateTime?
  name                 String?
  image                String?
  password             String?
  isPro                Boolean   @default(false)
  stripeCustomerId     String?   @unique
  stripeSubscriptionId String?   @unique
  editorPreferences    Json?
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt
  // items, collections, itemTypes, accounts, sessions, refreshTokens
  @@map("users")
}
```

- Both Stripe ids are `@unique`, so a webhook can find the user by `stripeCustomerId` with `findUnique`.
- The schema stores no subscription status or period end. The core flow doesn't need either. Section 11 lists an optional migration for showing "Renews on …" or "Cancels on …".
- The demo user is seeded with `isPro: false` (`prisma/seed-data.ts:32`).

### 2.2 NextAuth configuration

- **`src/auth.config.ts`:** the edge-safe base config. It holds the GitHub provider and a placeholder Credentials provider, and sets `pages.signIn`/`pages.error` to `/sign-in`.
- **`src/auth.ts`:** the full config, with the Prisma adapter and `session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_S }` (7 days).
- **The `jwt` callback:**
  - **User id:** stored in `token.id`, not `token.sub`. The brief's sample code uses `token.sub`; the plan adapts it to `token.id` (§7.2).
  - **On sign-in:** issues an app-level refresh token and sets `accessTokenExpires` to 15 minutes ahead.
  - **On later calls:** returns the token unchanged until it expires, then rotates the refresh token. A failed rotation sets `token.error = "RefreshTokenError"`.
- **The `session` callback:** copies `token.id` to `session.user.id` and `token.error` to `session.error`.
- **Types:** `src/types/next-auth.d.ts` extends `Session` (`user.id`, `error`) and `JWT` (`id`, `accessTokenExpires`, `refreshToken`, `error`). There is no `isPro` in either yet.
- **Proxy:** `src/proxy.ts` calls the full `@/auth` in the Node runtime. Its matcher **skips `/api`**, so a webhook route under `/api/webhooks/stripe` won't be redirected to sign-in.

### 2.3 How user data is accessed

| Need | Helper | Notes |
| --- | --- | --- |
| Signed-in user id | `getSessionUserId()` in `src/lib/auth/session.ts` | Returns `null` when signed out or when `session.error` is set. Used by every action and API route. |
| Pro flag | `getUserIsPro(userId)` in `src/lib/db/users.ts` | React `cache()`d per request; reads the DB, not the session. |
| Profile | `getProfileUser(userId)` | Name, email, image, `createdAt`, `hasPassword`. |
| Current user (sidebar) | `getCurrentUser()` | Calls `connection()` first so it never runs during prerender. |
| Counts | `getItemStats(userId)` in `src/lib/db/items.ts`, `getCollectionStats(userId)` in `src/lib/db/collections.ts` | `totalItems`, `totalCollections` (both cached). |

**Key point:** server code already reads `isPro` from the database, so gating needs no session change. Adding `isPro` to the session (§7.2) is still useful for client components and follows the brief. Server-side checks should keep using `getUserIsPro`, so a stale token can never grant or deny access.

### 2.4 Existing payment code

- **No Stripe code or dependency.** `stripe` isn't in `package.json`, and there are no routes, actions or helpers for it.
- **Homepage CTA:** `src/lib/constants/homepage.ts:158` says "No Stripe checkout yet, so upgrading starts with an account". `PRO_PLAN.cta` points to `REGISTER_PATH`.
- **Pricing UI:** `PricingPlans`/`PricingCard` in `src/components/home/` show $8/month or $72/year via `getProPlanPrice(period)`.
- **"PRO" badges:** shown in the sidebar for the File and Image types (`PRO_ITEM_TYPES` in `src/lib/constants/item-types.ts`) and in the user menu (`UserMenu.tsx:45`) when `user.isPro`.

---

## 3. Feature gating analysis

### 3.1 Free tier vs Pro (from `context/project-overview.md`)

| Feature | Free | Pro | Exists today? |
| --- | --- | --- | --- |
| Items | 50 | Unlimited | Yes (`createItem`) |
| Collections | 3 | Unlimited | Yes (`createCollection`) |
| Snippets, prompts, commands, notes, links | ✅ | ✅ | Yes |
| File and image uploads | ❌ | ✅ | Yes (`POST /api/upload`, `createItem` with `file`) |
| Custom types | ❌ | Coming soon | No |
| AI features (auto-tag, explain, optimizer) | ❌ | ✅ | No |
| Export (JSON/ZIP) | ❌ | ✅ | No |

> Spec: "During development, all users can access all features. Pro gating will be enabled before launch."
> So gating sits behind an env flag, `PRO_GATING_ENABLED`, which is **off unless it's exactly `true`**. It follows the pattern of `EMAIL_VERIFICATION_ENABLED` in `src/lib/auth/email-verification.ts`, but defaults the other way.

### 3.2 Where checks go

| Check | Location | Today | Planned behaviour |
| --- | --- | --- | --- |
| Item limit | `createItem` in `src/actions/items.ts` (after Zod parse, before the collection check) | No limit | Free users with `totalItems >= 50` get `{ success: false, error: "Free plan limit reached: 50 items. Upgrade to Pro for unlimited items." }`. |
| File/image items | `createItem`, when `getItemTypeFields(typeName).file` | Allowed for all | Free users are refused, and any uploaded key is deleted with `removeStoredFile`. |
| Upload | `POST /api/upload` in `src/app/api/upload/route.ts` (after auth, before the rate limit) | Allowed for all | `403` "File and image uploads are a Pro feature." Nothing is stored. |
| Collection limit | `createCollection` in `src/actions/collections.ts` | No limit | Free users with `totalCollections >= 3` get a limit error. |
| AI, export, custom types | Their future actions and routes | — | Call `requirePro(userId)` from the new `src/lib/billing/gating.ts`. |

**Not gated:**

- **Editing, deleting, favoriting and pinning:** only *creating* past the limit is blocked.
- **Existing data over the limit:** kept. The demo user already has 5 collections, which is more than 3.
- **Downgrades:** when a subscription ends, the user keeps everything and only loses the ability to create more.

**Race note:** "count, then insert" isn't atomic, so two parallel creates could reach 51. That's acceptable for a soft product limit. A transaction with `SELECT … FOR UPDATE` on the user row would close it if ever needed.

### 3.3 Settings page structure (`src/app/settings/page.tsx`)

- **Shape:** a server component inside `AppShell`.
- **Data:** `SettingsContent` runs in `<Suspense>` and calls `getSessionUserId()` then `getProfileUser()`, redirecting to `/sign-in` when either is missing.
- **Sections:** each is a `<section>` with `SectionHeader` (title + lucide icon) and a `Card className="px-6"`. They are:
  1. Editor preferences
  2. Change password (only when `user.hasPassword`)
  3. Danger zone (Delete account)
- **Plan:** add a **Billing** section (icon `CreditCard`) between Editor preferences and Change password, with `id="billing"` so links can point at `/settings#billing`.

---

## 4. API, action and env patterns to follow

### 4.1 Server actions (`src/actions/*.ts`)

- `"use server"` files. Each action:
  1. calls `getSessionUserId()` and returns `{ success: false, error: NOT_SIGNED_IN_ERROR }` when it's null;
  2. validates input with Zod (`safeParse`, `z.flattenError(...).fieldErrors`);
  3. wraps DB/external calls in `try/catch`, logs with `console.error("<What> failed", error)` and returns a generic user-facing error;
  4. returns `{ success: true, data }` or `{ success: false, error, fieldErrors? }`.
- Messages are module constants (e.g. `CREATE_ITEM_ERROR`).
- Clients show `result.error` with `toast.error`.
- Tests sit next to the action (`items.test.ts`), mock `@/lib/auth/session`, `@/lib/db/*` and `@/lib/prisma` with `vi.hoisted` + top-level `vi.mock`, and cover four cases: not signed in, invalid input, success and error.

### 4.2 API routes (`src/app/api/**/route.ts`)

- **Used for:** register, verify-email, items/[id], items/[id]/download and upload.
- **Shape:**
  - `export async function POST(request: Request)`
  - a local `error(message, status, headers?)` helper returning `NextResponse.json({ error }, { status })`
  - specific status codes (401, 403, 413, 429 with `Retry-After`)
- **Rate limiting:** `checkRateLimit(action, key)` from `src/lib/rate-limit.ts`. Actions are listed in `RATE_LIMITS`. It fails open when Upstash isn't configured.
- **Per the coding standards, webhooks belong in API routes** (not server actions): `src/app/api/webhooks/stripe/route.ts`.

### 4.3 Environment variables

- **External clients:** read env lazily inside a getter that throws a clear error when unset, and cache the client in a module variable. See `src/lib/r2.ts` (`getConfig()` + `getClient()`) and `src/lib/email/resend.ts`.
- **Absolute URLs:** come from `getAppUrl()` in `src/lib/app-url.ts`. It reads `APP_URL`, never the Host header, and throws in production when it's unset. Use it for Checkout `success_url`/`cancel_url` and the portal `return_url`.
- **Feature flags:** small exported functions such as `isEmailVerificationEnabled()` that trim and lowercase the value.
- **Docs:** each variable is documented with a comment in `.env.example`.

---

## 5. Architecture

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant A as Next.js server action
    participant S as Stripe
    participant W as /api/webhooks/stripe
    participant DB as Neon (User)

    U->>A: startCheckout("monthly" | "yearly")
    A->>DB: read stripeCustomerId
    A->>S: customers.create (first time only)
    A->>DB: save stripeCustomerId
    A->>S: checkout.sessions.create(mode=subscription)
    A-->>U: redirect(session.url)
    U->>S: pays on hosted Checkout
    S-->>U: redirect /settings?checkout=success
    S->>W: checkout.session.completed / customer.subscription.*
    W->>S: subscriptions.retrieve(id) (latest state)
    W->>DB: isPro, stripeSubscriptionId
    U->>U: reload → jwt callback re-reads isPro
    U->>A: openBillingPortal()
    A->>S: billingPortal.sessions.create
    A-->>U: redirect(portal.url)
```

**Design choices:**

- **Webhook is the source of truth.** The success redirect only shows "Processing your upgrade…". `isPro` is set only by the verified webhook, never by the `success_url`.
- **Re-fetch the subscription on every event.** Stripe doesn't guarantee event order, so the handler doesn't trust the event payload's snapshot. It retrieves the subscription, writes its current state and stays idempotent. One extra API call per event is cheap at this volume.
- **Customer before checkout.** The Stripe customer is created (with `metadata.userId`) before the first Checkout and saved on the user. The webhook finds users by `stripeCustomerId`, with `client_reference_id` and `metadata.userId` as fallbacks.
- **Pro statuses:**
  - `active` and `trialing` count as Pro.
  - `past_due` also counts (grace while Stripe retries the card; see §11).
  - `canceled`, `unpaid`, `incomplete`, `incomplete_expired` and `paused` don't.
- **Server actions, not API routes, for Checkout and Portal.** They're simple mutations that end in `redirect()`. Only the webhook needs a route.

---

## 6. Files to create

### 6.1 `src/lib/stripe.ts`: Stripe client

```ts
import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Server-only Stripe client. Uses the API version pinned by the installed `stripe` package,
 * so request and response types always match the SDK.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Stripe is not configured (STRIPE_SECRET_KEY)");
  client = new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "DevStash" } });
  return client;
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("Stripe is not configured (STRIPE_WEBHOOK_SECRET)");
  return secret;
}
```

> **API version:** check the pinned version after `npm install stripe` (it should be `2026-12-16.endive` or close to it). In this API, a subscription's period fields live on **subscription items** (`subscription.items.data[0].current_period_end`), and flexible billing mode reports scheduled cancellation via `cancel_at`. The core flow reads neither.

### 6.2 `src/lib/billing/plans.ts`: billing periods and price ids

```ts
import { BILLING_PERIODS, type BillingPeriod } from "@/lib/pricing";

const PRICE_ENV: Record<BillingPeriod, string> = {
  monthly: "STRIPE_PRICE_ID_MONTHLY",
  yearly: "STRIPE_PRICE_ID_YEARLY",
};

export function isBillingPeriod(value: unknown): value is BillingPeriod {
  return typeof value === "string" && (BILLING_PERIODS as readonly string[]).includes(value);
}

/** The Stripe price id for a billing period; throws when it isn't configured. */
export function getPriceId(period: BillingPeriod): string {
  const name = PRICE_ENV[period];
  const id = process.env[name]?.trim();
  if (!id) throw new Error(`Stripe is not configured (${name})`);
  return id;
}

/** Subscription statuses that grant Pro. */
const PRO_STATUSES: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);

export function isProSubscriptionStatus(status: string): boolean {
  return PRO_STATUSES.has(status);
}
```

### 6.3 `src/lib/billing/gating.ts`: free-tier limits

```ts
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getUserIsPro } from "@/lib/db/users";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";

/** Pro gating is off unless PRO_GATING_ENABLED is exactly "true" (spec: all features open during development). */
export function isProGatingEnabled(): boolean {
  return process.env.PRO_GATING_ENABLED?.trim().toLowerCase() === "true";
}

export const ITEM_LIMIT_ERROR = `Free plan limit reached: ${FREE_ITEM_LIMIT} items. Upgrade to Pro for unlimited items.`;
export const COLLECTION_LIMIT_ERROR = `Free plan limit reached: ${FREE_COLLECTION_LIMIT} collections. Upgrade to Pro for unlimited collections.`;
export const PRO_FEATURE_ERROR = "This is a Pro feature. Upgrade to Pro to use it.";
export const UPLOADS_PRO_ERROR = "File and image uploads are a Pro feature.";

/** Pure rule, unit-tested on its own. */
export function isOverLimit(count: number, limit: number, isPro: boolean): boolean {
  return !isPro && count >= limit;
}

/** True when the user may use Pro-only features (always true while gating is off). */
export async function hasProAccess(userId: string): Promise<boolean> {
  if (!isProGatingEnabled()) return true;
  return getUserIsPro(userId);
}

/** null when the user can create another item, otherwise the message to show. */
export async function getItemLimitError(userId: string): Promise<string | null> {
  if (await hasProAccess(userId)) return null;
  const { totalItems } = await getItemStats(userId);
  return isOverLimit(totalItems, FREE_ITEM_LIMIT, false) ? ITEM_LIMIT_ERROR : null;
}

export async function getCollectionLimitError(userId: string): Promise<string | null> {
  if (await hasProAccess(userId)) return null;
  const { totalCollections } = await getCollectionStats(userId);
  return isOverLimit(totalCollections, FREE_COLLECTION_LIMIT, false) ? COLLECTION_LIMIT_ERROR : null;
}
```

> `getItemStats` and `getCollectionStats` are wrapped in React `cache()`. Inside a server action, that cache is per request, so the counts are fresh.

### 6.4 `src/lib/db/billing.ts`: billing queries

```ts
import { prisma } from "@/lib/prisma";

export interface BillingUser {
  id: string;
  email: string;
  name: string | null;
  isPro: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export async function getBillingUser(userId: string): Promise<BillingUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, isPro: true, stripeCustomerId: true, stripeSubscriptionId: true },
  });
}

/** Saves the customer id only if none is set yet; returns the id now stored. */
export async function saveStripeCustomerId(userId: string, customerId: string): Promise<string | null> {
  await prisma.user.updateMany({ where: { id: userId, stripeCustomerId: null }, data: { stripeCustomerId: customerId } });
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { stripeCustomerId: true } });
  return user?.stripeCustomerId ?? null;
}

export async function findUserIdByCustomerId(customerId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { stripeCustomerId: customerId }, select: { id: true } });
  return user?.id ?? null;
}

/** Writes the subscription's current state; returns false when no user matched. */
export async function updateUserSubscription(
  userId: string,
  data: { isPro: boolean; stripeSubscriptionId: string | null; stripeCustomerId: string },
): Promise<boolean> {
  const { count } = await prisma.user.updateMany({ where: { id: userId }, data });
  return count > 0;
}
```

> `stripeSubscriptionId` is `@unique`. When a canceled subscription is replaced by a new one, the write simply overwrites it on the same user, so no conflict arises. Clearing it to `null` on `canceled` keeps the "Manage billing" vs "Upgrade" logic simple.

### 6.5 `src/lib/billing/customers.ts`: get or create the Stripe customer

```ts
import { getBillingUser, saveStripeCustomerId } from "@/lib/db/billing";
import { getStripe } from "@/lib/stripe";

/** The user's Stripe customer id, creating the customer on first use. */
export async function getOrCreateStripeCustomer(userId: string): Promise<string> {
  const user = await getBillingUser(userId);
  if (!user) throw new Error("User not found");
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await getStripe().customers.create(
    { email: user.email, name: user.name ?? undefined, metadata: { userId } },
    // Two quick clicks create one customer, not two.
    { idempotencyKey: `devstash-customer-${userId}` },
  );

  const stored = await saveStripeCustomerId(userId, customer.id);
  if (!stored) throw new Error("Saving the Stripe customer failed");
  return stored;
}
```

### 6.6 `src/lib/billing/webhooks.ts`: event handling (kept out of the route so it can be unit-tested)

```ts
import type Stripe from "stripe";

import { isProSubscriptionStatus } from "@/lib/billing/plans";
import { findUserIdByCustomerId, updateUserSubscription } from "@/lib/db/billing";
import { getStripe } from "@/lib/stripe";

export const HANDLED_EVENTS = new Set<Stripe.Event.Type>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
]);

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/** Reads the latest subscription from Stripe and writes it to the user. Safe to repeat and to run out of order. */
export async function syncSubscription(subscriptionId: string, fallbackUserId?: string | null): Promise<void> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const customerId = idOf(subscription.customer);
  if (!customerId) throw new Error(`Subscription ${subscriptionId} has no customer`);

  const userId =
    (await findUserIdByCustomerId(customerId)) ?? fallbackUserId ?? subscription.metadata.userId ?? null;
  if (!userId) {
    console.error("Stripe webhook: no user for customer", customerId);
    return; // Acknowledge: retrying won't find a user either.
  }

  const isPro = isProSubscriptionStatus(subscription.status);
  await updateUserSubscription(userId, {
    isPro,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.status === "canceled" ? null : subscription.id,
  });
}

/** Subscription id for invoice events (moved under `parent` in recent API versions). */
function subscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  return idOf(invoice.parent?.subscription_details?.subscription ?? null);
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription") return;
      const subscriptionId = idOf(session.subscription);
      if (subscriptionId) await syncSubscription(subscriptionId, session.client_reference_id);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      await syncSubscription(event.data.object.id);
      return;
    case "invoice.paid":
    case "invoice.payment_failed": {
      const subscriptionId = subscriptionIdFromInvoice(event.data.object);
      if (subscriptionId) await syncSubscription(subscriptionId);
      // payment_failed: Stripe's own dunning emails can notify the customer (Dashboard setting).
      return;
    }
    default:
      return;
  }
}
```

> Verify the exact invoice shape against the installed SDK types. Recent API versions moved `invoice.subscription` to `invoice.parent.subscription_details.subscription`. If TypeScript disagrees, follow the SDK types.

### 6.7 `src/app/api/webhooks/stripe/route.ts`: webhook endpoint

```ts
import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { HANDLED_EVENTS, handleStripeEvent } from "@/lib/billing/webhooks";
import { getStripe, getStripeWebhookSecret } from "@/lib/stripe";

/**
 * Stripe webhook. Not behind auth (the proxy matcher skips /api); trust comes from the signature.
 * Returns 400 on a bad signature, 500 when handling fails (Stripe retries), 200 otherwise.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  // The raw body is required for signature verification: never call request.json() first.
  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, getStripeWebhookSecret());
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!HANDLED_EVENTS.has(event.type)) return NextResponse.json({ received: true });

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`Stripe webhook ${event.type} (${event.id}) failed`, error);
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
```

> **Runtime:** route handlers run on Node by default, and `stripe` needs Node crypto, so the default is right. Don't add `export const runtime = "edge"`.

### 6.8 `src/actions/billing.ts`: Checkout and Billing Portal actions

```ts
"use server";

import { redirect } from "next/navigation";

import { getOrCreateStripeCustomer } from "@/lib/billing/customers";
import { getPriceId, isBillingPeriod } from "@/lib/billing/plans";
import { getAppUrl } from "@/lib/app-url";
import { getSessionUserId } from "@/lib/auth/session";
import { getBillingUser } from "@/lib/db/billing";
import { checkRateLimit, getRateLimitMessage } from "@/lib/rate-limit";
import { getStripe } from "@/lib/stripe";

const NOT_SIGNED_IN_ERROR = "You need to be signed in.";
const INVALID_PERIOD_ERROR = "Choose monthly or yearly billing.";
const CHECKOUT_ERROR = "Could not start checkout. Please try again.";
const PORTAL_ERROR = "Could not open billing. Please try again.";
const ALREADY_PRO_ERROR = "You're already on Pro. Use Manage billing to change your plan.";
const NO_BILLING_ERROR = "There's no billing account yet. Upgrade to Pro first.";

export type BillingActionResult = { success: false; error: string };

/** Starts Stripe Checkout for Pro; on success this redirects and never returns. */
export async function startCheckout(period: unknown): Promise<BillingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };
  if (!isBillingPeriod(period)) return { success: false, error: INVALID_PERIOD_ERROR };

  const limit = await checkRateLimit("checkout", userId);
  if (!limit.success) return { success: false, error: getRateLimitMessage(limit.reset) };

  let url: string | null;
  try {
    const user = await getBillingUser(userId);
    if (!user) return { success: false, error: NOT_SIGNED_IN_ERROR };
    if (user.isPro && user.stripeSubscriptionId) return { success: false, error: ALREADY_PRO_ERROR };

    const customer = await getOrCreateStripeCustomer(userId);
    const appUrl = getAppUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: userId,
      line_items: [{ price: getPriceId(period), quantity: 1 }],
      subscription_data: { metadata: { userId } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/settings?checkout=success#billing`,
      cancel_url: `${appUrl}/settings?checkout=canceled#billing`,
    });
    url = session.url;
  } catch (error) {
    console.error("Start checkout failed", error);
    return { success: false, error: CHECKOUT_ERROR };
  }

  if (!url) return { success: false, error: CHECKOUT_ERROR };
  redirect(url); // outside try/catch: redirect() throws by design
}

/** Opens the Stripe Billing Portal (change plan, payment method, invoices, cancel). */
export async function openBillingPortal(): Promise<BillingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  let url: string;
  try {
    const user = await getBillingUser(userId);
    if (!user?.stripeCustomerId) return { success: false, error: NO_BILLING_ERROR };

    const portal = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppUrl()}/settings#billing`,
    });
    url = portal.url;
  } catch (error) {
    console.error("Open billing portal failed", error);
    return { success: false, error: PORTAL_ERROR };
  }

  redirect(url);
}
```

### 6.9 `src/components/settings/BillingSection.tsx` (server) and `BillingActions.tsx` (client)

**Server (`BillingSection.tsx`):**

```tsx
import { CreditCard } from "lucide-react";

import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { BillingActions } from "@/components/settings/BillingActions";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getBillingUser } from "@/lib/db/billing";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";

export async function BillingSection({ userId }: { userId: string }) {
  const [user, items, collections] = await Promise.all([
    getBillingUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
  ]);
  if (!user) return null;

  return (
    <section id="billing" className="scroll-mt-20">
      <SectionHeader title="Billing" icon={CreditCard} />
      <Card className="gap-4 px-6">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">Current plan</p>
          <Badge variant={user.isPro ? "default" : "outline"}>{user.isPro ? "Pro" : "Free"}</Badge>
        </div>
        {!user.isPro && (
          <p className="text-sm text-muted-foreground">
            {items.totalItems} / {FREE_ITEM_LIMIT} items · {collections.totalCollections} / {FREE_COLLECTION_LIMIT} collections
          </p>
        )}
        <BillingActions isPro={user.isPro} hasBillingAccount={user.stripeCustomerId !== null} />
      </Card>
    </section>
  );
}
```

**Client (`BillingActions.tsx`):** uses the shadcn `Switch` the homepage already uses for monthly/yearly, plus `useTransition`. It shows:

- **Free users:** a monthly/yearly toggle with the price from `getProPlanPrice(period)` and an "Upgrade to Pro" button that calls `startCheckout(period)`, showing `toast.error(result.error)` on failure.
- **Pro users or anyone with a customer id:** a "Manage billing" button that calls `openBillingPortal()`.
- **On `?checkout=success`:** a "Processing your upgrade… refresh in a moment" notice until the user is Pro. It reads `useSearchParams` inside a client child, wrapped in `<Suspense>`.
- **On `?checkout=canceled`:** a neutral "Checkout canceled" toast.

### 6.10 Tests to create (unit tests, actions and `src/lib` only)

| File | Covers |
| --- | --- |
| `src/lib/billing/plans.test.ts` | `isBillingPeriod` (valid, invalid, non-string); `getPriceId` (reads env, throws when blank); `isProSubscriptionStatus` (each status) |
| `src/lib/billing/gating.test.ts` | `isProGatingEnabled` (`"true"`, `" TRUE "`, unset, `"false"`); `isOverLimit` (below, at and over the limit, Pro); `getItemLimitError`/`getCollectionLimitError` with mocked stats and `getUserIsPro` (gating off → null, Pro → null, free at limit → message) |
| `src/lib/billing/webhooks.test.ts` | Mock `@/lib/stripe` and `@/lib/db/billing`: checkout completed (subscription mode → sync with `client_reference_id`; payment mode ignored); subscription updated active → `isPro: true`; deleted/canceled → `isPro: false` and id `null`; past_due → Pro; unknown customer → no write, no throw; invoice events use `parent.subscription_details` |
| `src/lib/billing/customers.test.ts` | Existing customer id returned without a Stripe call; new customer created with `metadata.userId` + idempotency key and saved; race (another id already saved) returns the stored id |
| `src/actions/billing.test.ts` | `startCheckout`: not signed in, invalid period, rate limited, already Pro, success (expect `redirect` called with the session URL), Stripe error → `CHECKOUT_ERROR`. `openBillingPortal`: not signed in, no customer, success, error. Mock `next/navigation`'s `redirect` to throw a sentinel |
| `src/actions/items.test.ts` (extend) | Item limit error returned without insert; file item refused for free users with gating on (upload removed) |
| `src/actions/collections.test.ts` (extend) | Collection limit error returned without insert |

---

## 7. Files to modify

### 7.1 `package.json`

```bash
npm install stripe
```

`@stripe/stripe-js` isn't needed: hosted Checkout is a plain redirect.

### 7.2 `src/auth.ts`: sync `isPro` into the session (workaround from the brief)

The brief notes that `trigger === "update"` doesn't reliably pick up webhook changes, so the JWT callback should re-read `isPro` from the database on every validation. **Adapt it to this codebase:**

- the id lives in `token.id` (not `token.sub`);
- don't query for a token that's already in an error state;
- keep the refresh-token rotation logic unchanged.

```ts
import { prisma } from "@/lib/prisma";

async function withIsPro(token: JWT): Promise<JWT> {
  if (!token.id || token.error) return token;
  // Always re-read so a Stripe webhook's change shows up on the next request (a reload after checkout).
  const dbUser = await prisma.user.findUnique({ where: { id: token.id }, select: { isPro: true } });
  return { ...token, isPro: dbUser?.isPro ?? false };
}

// callbacks.jwt:
async jwt({ token, user }) {
  if (user?.id) {
    return withIsPro({
      ...token,
      id: user.id,
      refreshToken: await issueRefreshToken(user.id),
      accessTokenExpires: Date.now() + ACCESS_TOKEN_TTL_MS,
      error: undefined,
    });
  }

  if (token.error) return token;
  if (Date.now() < token.accessTokenExpires) return withIsPro(token);

  return withIsPro(await refreshAccessToken(token));
},

// callbacks.session:
session({ session, token }) {
  session.user.id = token.id;
  session.user.isPro = token.isPro ?? false;
  session.error = token.error;
  return session;
},
```

**Cost:** one primary-key lookup per `auth()` call. The proxy calls `auth()` on every matched page request, and `getSessionUserId()` calls it again in server code, so a page load runs this query about twice. That's acceptable for a PK lookup on Neon. If it shows up in profiling, run it only when `accessTokenExpires` rolls over (the 15-minute window) and accept up to 15 minutes of staleness.

> Server-side gating should **still** call `getUserIsPro(userId)` (DB), not `session.user.isPro`. The session copy is for client components and display.

### 7.3 `src/types/next-auth.d.ts`

```ts
declare module "next-auth" {
  interface Session {
    user: { id: string; isPro: boolean } & DefaultSession["user"];
    error?: AuthError;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    isPro?: boolean;
    accessTokenExpires: number;
    refreshToken: string;
    error?: AuthError;
  }
}
```

### 7.4 `src/lib/rate-limit.ts`

- Add `"checkout"` to the `RateLimitAction` union.
- Add `checkout: { requests: 10, window: "1 h" }` to `RATE_LIMITS`.
- Key it by user id (not IP), like `upload`.

### 7.5 `src/actions/items.ts`: `createItem`

After the Zod parse and `isOwnUploadOfKind` check, and before the collection check:

```ts
const limitError = await getItemLimitError(userId);
if (limitError) {
  if (file) await removeStoredFile(file.key);
  return { success: false, error: limitError };
}
if (file && !(await hasProAccess(userId))) {
  await removeStoredFile(file.key);
  return { success: false, error: UPLOADS_PRO_ERROR, fieldErrors: { file: [UPLOADS_PRO_ERROR] } };
}
```

Wrap both calls in the existing `try/catch` style. If the lookup fails, return `CREATE_ITEM_ERROR` and keep the upload, matching how the collection check already behaves.

### 7.6 `src/actions/collections.ts`: `createCollection`

After the Zod parse:

```ts
try {
  const limitError = await getCollectionLimitError(userId);
  if (limitError) return { success: false, error: limitError };
} catch (error) {
  console.error("Checking collection limit failed", error);
  return { success: false, error: CREATE_COLLECTION_ERROR };
}
```

### 7.7 `src/app/api/upload/route.ts`: `POST`

Right after the `userId` check and before the rate limit, so free users don't spend their upload quota:

```ts
if (!(await hasProAccess(userId))) return error(UPLOADS_PRO_ERROR, 403);
```

`DELETE /api/upload` (discarding a draft) stays open.

### 7.8 `src/app/settings/page.tsx`

- Render `<BillingSection userId={userId} />` between Editor preferences and Change password.
- Add a skeleton block to `SettingsContentSkeleton` (`<Skeleton className="h-40 w-full rounded-xl" />`).
- Update the top doc comment to list Billing.

### 7.9 `src/actions/profile.ts`: `deleteAccount`

Before the delete transaction, cancel any live subscription so a deleted user isn't billed again:

```ts
const user = await prisma.user.findUnique({
  where: { id: userId },
  select: { email: true, stripeSubscriptionId: true },
});
// ... demo check ...
if (user.stripeSubscriptionId) {
  try {
    await getStripe().subscriptions.cancel(user.stripeSubscriptionId);
  } catch (error) {
    console.error("Canceling Stripe subscription on account delete failed", error);
    return { success: false, error: DELETE_ACCOUNT_ERROR }; // don't delete while still billing
  }
}
```

- **Customer record:** leave the Stripe customer as it is, for invoices and records.
- **Late webhook:** the `customer.subscription.deleted` webhook that follows finds no user and is acknowledged (`syncSubscription` returns early).
- **Tests:** extend `src/actions/profile.test.ts` with three cases: a subscription is canceled first, a cancel failure blocks the delete, and no subscription means no Stripe call.
- **Same gap in `npm run db:cleanup`:** the script deletes users directly. With real subscriptions in the dev database it should cancel them too, or refuse to delete users who have a `stripeSubscriptionId`.

### 7.10 `src/lib/constants/homepage.ts`: `PRO_PLAN.cta`

- Change `href` from `REGISTER_PATH` to `"/settings#billing"`.
- Remove the "No Stripe checkout yet" comment.

Signed-out visitors are sent to `/sign-in?callbackUrl=/settings`, because `/settings` is protected and the proxy adds `callbackUrl`. The sign-in page links to Register for new users. The free plan CTA stays on Register.

### 7.11 UI hints for limits (optional, small)

- **New item dialog:** the type picker (`ItemTypePicker`) could show a small "PRO" badge on File and Image when gating is on and the user is free. The server check is the real guard.
- **Sidebar:** the "PRO" badges on File/Image already exist.
- **Error toasts:** limit errors already surface through the existing toasts in `NewItemForm` and `CollectionForm`, so no client changes are strictly required.

### 7.12 `.env.example`

```bash
# Stripe (test keys from https://dashboard.stripe.com/test/apikeys).
STRIPE_SECRET_KEY=""
# Not used by hosted Checkout; keep for future client-side Stripe.js work.
STRIPE_PUBLISHABLE_KEY=""
# From `stripe listen` locally, or the endpoint's signing secret in the Dashboard.
STRIPE_WEBHOOK_SECRET=""
# Price ids (price_...) for DevStash Pro: $8/month and $72/year.
STRIPE_PRICE_ID_MONTHLY=""
STRIPE_PRICE_ID_YEARLY=""
# Set to "true" to enforce the free tier (50 items, 3 collections, no uploads). Off by default during development.
PRO_GATING_ENABLED=
```

### 7.13 Docs

- `context/current-feature.md`: history entry when complete.
- `CLAUDE.md` "Commands": add `stripe listen --forward-to localhost:3000/api/webhooks/stripe` for local webhook testing.

---

## 8. Stripe Dashboard setup

Do everything in **test mode** first, then repeat in live mode before launch.

1. **Account:** create or sign in to the Stripe account and switch to **Test mode**.
2. **Product:** Product catalog → Add product.
   - Name: **DevStash Pro**. Description: "Unlimited items and collections, file and image uploads, AI features, export."
   - Price 1: **$8.00 USD**, Recurring, **Monthly**. Copy the `price_…` id into `STRIPE_PRICE_ID_MONTHLY`.
   - Price 2: **$72.00 USD**, Recurring, **Yearly**. Copy the id into `STRIPE_PRICE_ID_YEARLY`.
3. **API keys:** Developers → API keys. Copy the **Secret key** (`sk_test_…`) into `STRIPE_SECRET_KEY`. Optionally create a **restricted key** with write access only to Customers, Checkout Sessions, Subscriptions and Customer portal.
4. **Customer portal:** Settings → Billing → Customer portal.
   - Allow customers to update payment methods, view invoice history and update billing info.
   - **Cancel subscriptions:** at end of billing period, and collect a cancellation reason.
   - **Switch plans:** add DevStash Pro with both prices (monthly ↔ yearly), with prorations on.
   - Set the **default redirect link** to `<APP_URL>/settings#billing`, and fill in business name, privacy policy and terms links.
5. **Billing settings:** Settings → Billing → Subscriptions and emails.
   - Turn on **Smart Retries** for failed payments.
   - Decide what happens after all retries fail: **cancel the subscription** (recommended; it fires `customer.subscription.deleted`) or mark it unpaid.
   - Turn on customer emails for failed payments and expiring cards, so the app doesn't need to send them.
6. **Webhook (production):** Developers → Webhooks → Add endpoint.
   - URL: `https://<your-domain>/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`, `invoice.paid`, `invoice.payment_failed`.
   - Copy the **signing secret** (`whsec_…`) into the production `STRIPE_WEBHOOK_SECRET`.
7. **Webhook (local development):**

   ```bash
   stripe login
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

   Copy the `whsec_…` it prints into the local `.env` (it's a different secret from the Dashboard endpoint's).
8. **Branding:** Settings → Branding. Add the DevStash logo and the accent colour so Checkout and the portal match the app.
9. **Before launch:**
   - Repeat steps 2–6 in **live mode**; live price ids and secrets differ from test.
   - Set `APP_URL` in production.
   - Set `PRO_GATING_ENABLED=true`.

---

## 9. Testing checklist

### Automated

- [ ] `npm test`: all new and extended unit tests pass (§6.10)
- [ ] `npm run lint` and `npm run build` pass (type-checks the Stripe SDK types, including invoice `parent`)

### Local, with Stripe test mode and `stripe listen` running

Setup: `PRO_GATING_ENABLED=true`, a fresh test user.

**Checkout and upgrade**

- [ ] Settings shows **Free** plan, usage "x / 50 items · y / 3 collections", monthly/yearly toggle with $8 and $72 prices
- [ ] Upgrade (monthly) → redirected to Stripe Checkout showing $8/month and the user's email
- [ ] Pay with `4242 4242 4242 4242` (any future date, any CVC) → back on `/settings?checkout=success`
- [ ] `stripe listen` shows `checkout.session.completed` and `customer.subscription.created` delivered with **200**
- [ ] After reload: plan shows **Pro**, user menu shows the PRO badge, DB has `isPro = true`, `stripeCustomerId` and `stripeSubscriptionId` set
- [ ] Upgrade again is refused ("You're already on Pro…")
- [ ] 3-D Secure card `4000 0025 0000 3155` completes after authentication
- [ ] Cancel on the Checkout page → back on `/settings?checkout=canceled`, still Free, no subscription in Stripe

**Billing Portal**

- [ ] Manage billing opens the portal for the right customer and returns to `/settings#billing`
- [ ] Switch monthly → yearly in the portal → `customer.subscription.updated` 200, user stays Pro
- [ ] Cancel at period end → still Pro until the period ends (status stays `active`)
- [ ] Reactivate before the period ends → still Pro
- [ ] Cancel immediately (Dashboard or `stripe subscriptions cancel sub_…`) → `customer.subscription.deleted` → `isPro = false`, `stripeSubscriptionId = null`, can upgrade again (the existing customer is reused, so no duplicate customer)

**Payment failures and renewals**

- [ ] Update the payment method to `4000 0000 0000 0341` (attaches, then fails to charge); use a **test clock** to advance past renewal → `invoice.payment_failed`, status `past_due`, user stays Pro (grace)
- [ ] Advance the clock until retries are exhausted → subscription canceled → user is Free
- [ ] Successful renewal on a test clock → `invoice.paid`, user stays Pro

**Webhook robustness**

- [ ] A request with a missing or wrong `stripe-signature` returns **400** and changes nothing
- [ ] Resending the same event (`stripe events resend evt_…`) is harmless
- [ ] `stripe trigger customer.subscription.updated` for an unknown customer returns 200 and logs "no user for customer"
- [ ] A DB error during handling returns 500, and Stripe's retry later succeeds

**Gating** (`PRO_GATING_ENABLED=true`, free user)

- [ ] 50th item can be created; the 51st shows the limit toast and nothing is saved
- [ ] 3rd collection can be created; the 4th shows the limit toast
- [ ] Uploading a file or image → `403` "File and image uploads are a Pro feature.", nothing stored in R2
- [ ] Editing, deleting, favoriting and pinning still work above the limits
- [ ] After upgrading, the limits are gone without signing out (reload only)
- [ ] After the subscription ends, existing items and collections over the limit remain and can be edited; creating more is blocked

**Gating off** (`PRO_GATING_ENABLED` unset)

- [ ] Free users can create past the limits and upload, as now

**Session sync**

- [ ] After the webhook sets `isPro`, a plain reload shows Pro in the session (`session.user.isPro`) and in the UI, with no sign-out

**Account deletion**

- [ ] Delete account with an active subscription → subscription canceled in Stripe, user deleted, signed out
- [ ] A Stripe error during cancel → account **not** deleted, error toast shown

**Other**

- [ ] Homepage "Upgrade to Pro" → signed in: `/settings#billing`; signed out: sign-in with `callbackUrl=/settings`
- [ ] No console errors on `/settings` and the homepage
- [ ] Settings Billing section fits at 360px without horizontal overflow

---

## 10. Implementation order

Each step ends with `npm test`, lint and build, following the project workflow (a branch per feature, tests and build before committing).

1. **Stripe Dashboard (test mode):** product, two prices, API key, portal settings (§8 steps 1–5). Fill in `.env`.
2. **Foundations:**
   - `npm install stripe`
   - `src/lib/stripe.ts`, `src/lib/billing/plans.ts`
   - `.env.example` comments and `PRO_GATING_ENABLED`
   - tests for `plans`
3. **Data layer:** `src/lib/db/billing.ts` and `src/lib/billing/customers.ts`, with tests.
4. **Webhook:** `src/lib/billing/webhooks.ts`, `src/app/api/webhooks/stripe/route.ts` and tests. Verify with `stripe listen` + `stripe trigger checkout.session.completed`.
5. **Checkout and Portal actions:** `src/actions/billing.ts` and the `checkout` rate limit, with tests.
6. **Settings UI:** `BillingSection` + `BillingActions` on `/settings`. Run a full test-mode upgrade end to end (§9 Checkout and Billing Portal).
7. **Session sync:** the `src/auth.ts` JWT/session callbacks and `next-auth.d.ts` (§7.2–7.3). Check that a reload after the webhook shows Pro.
8. **Gating:**
   - `src/lib/billing/gating.ts`
   - checks in `createItem`, `createCollection` and `POST /api/upload`
   - extended action tests
   - manual gating checks with the flag on and off
9. **Account deletion:** cancel the subscription in `deleteAccount` (and decide on `db:cleanup`), with tests.
10. **Homepage CTA:** `PRO_PLAN.cta` → `/settings#billing`.
11. **Hardening:** failure and renewal checks with test clocks, signature failure, event resend.
12. **Launch:** live-mode Dashboard setup, production webhook endpoint and secret, `APP_URL`, and `PRO_GATING_ENABLED=true` in production.

Steps 2–5 can ship together as "billing backend"; steps 6–10 can be one or two follow-up features.

---

## 11. Open decisions

| Decision | Recommendation | Alternatives |
| --- | --- | --- |
| Is `past_due` still Pro? | **Yes**, as a grace period while Stripe retries; access ends when retries finish and the subscription is canceled. | Drop to Free at once on `past_due` (stricter; frustrating for expired-card cases). |
| Store status and period end? | **Not needed for launch.** For "Renews on…" / "Cancels on…" in Settings, add `stripeSubscriptionStatus String?`, `stripeCurrentPeriodEnd DateTime?` and `stripeCancelAt DateTime?` via `npx prisma migrate dev --name add_subscription_details`. Fill them in `syncSubscription` from `subscription.status`, `items.data[0].current_period_end` and `cancel_at`. | Fetch from Stripe on each Settings render (slower; adds API calls). |
| Free trial? | None (spec doesn't mention one). | `subscription_data.trial_period_days: 7` in Checkout; `trialing` already counts as Pro. |
| Over-limit content after a downgrade | **Keep and allow editing**; block only new creates. | Make extra items read-only (more code, unclear benefit). |
| Demo account | Leave Free. Its 5 collections are over the limit, which is useful for testing "over the limit" with gating on. | Seed it as Pro for demos. |
| `isPro` in JWT on every request | **As the brief says** (always re-read). | Only re-read when the 15-minute access window renews (fewer queries, up to 15 minutes stale). |
| Taxes | Off for now. | Turn on Stripe Tax (`automatic_tax: { enabled: true }` in Checkout) before selling where VAT/GST applies. |
