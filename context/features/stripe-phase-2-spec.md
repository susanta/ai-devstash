# Stripe Integration Phase 2: Integration & UI

## Overview

Connect the Phase 1 infrastructure to Stripe so users can upgrade to DevStash Pro, manage billing and lose or keep Pro as their subscription changes. Add:

- Checkout and Billing Portal server actions
- the Stripe webhook that keeps `isPro` in sync
- free-tier limits enforced in item, collection and upload code
- a Billing section on `/settings`
- the homepage "Upgrade to Pro" link
- subscription cancellation on account delete

End-to-end testing needs Stripe test mode and the **Stripe CLI** (`stripe listen`, `stripe trigger`).

Reference: `docs/stripe-integration-plan.md` (section numbers below point there). Requires Phase 1 (`stripe-phase-1-spec.md`) to be complete.

## Prerequisites

- **Stripe test mode, Dashboard setup (§8 steps 1–5):**
  - product **DevStash Pro** with two recurring prices, $8.00 monthly and $72.00 yearly
  - secret key
  - Customer portal: update payment method, invoices, cancel at period end, switch monthly ↔ yearly
  - Smart Retries on; cancel the subscription after retries fail
- **Local `.env`:** `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY`, and `STRIPE_WEBHOOK_SECRET` from `stripe listen`.
- **Stripe CLI** installed and logged in: `stripe login`.

## Requirements

### Webhook

**Logic in `src/lib/billing/webhooks.ts` (§6.6):**

- `HANDLED_EVENTS`:
  - `checkout.session.completed`
  - `customer.subscription.created`, `.updated`, `.deleted`, `.paused`, `.resumed`
  - `invoice.paid`, `invoice.payment_failed`
- `syncSubscription(subscriptionId, fallbackUserId?)`:
  - **always retrieves the latest subscription from Stripe**, so out-of-order and repeated events are safe
  - finds the user by `stripeCustomerId`, falling back to `client_reference_id`, then `metadata.userId`
  - writes `isPro` from `isProSubscriptionStatus`, the customer id, and the subscription id (`null` when canceled)
  - when no user is found: logs and returns without throwing, so the event is acknowledged
- `handleStripeEvent(event)`:
  - **Checkout:** only `mode === "subscription"` sessions.
  - **Subscription events:** sync by the subscription id.
  - **Invoice events:** take the subscription id from `invoice.parent.subscription_details.subscription`. Follow the installed SDK types if they differ.

**Route in `src/app/api/webhooks/stripe/route.ts` (§6.7):**

- Node runtime (the default).
- Reads the **raw body** with `request.text()` and verifies it with `constructEvent` and the `stripe-signature` header.
- Responses:
  - **400:** missing or invalid signature
  - **200:** unhandled event types
  - **500:** handling failed, so Stripe retries
  - **200:** success
- No auth: the proxy matcher already skips `/api`. Trust comes from the signature.

### Checkout and Billing Portal: `src/actions/billing.ts` (§6.8)

- `startCheckout(period)`:
  - **Refusals, in order:** not signed in → error; invalid period → error; `checkout` rate limit (from Phase 1) → rate-limit message; already Pro with a subscription → "You're already on Pro…"
  - **Session:** gets or creates the Stripe customer, then creates a Checkout Session with:
    - `mode: "subscription"`, `customer`, `client_reference_id: userId`
    - `subscription_data.metadata.userId`
    - `allow_promotion_codes`
    - `success_url` `/settings?checkout=success#billing`, `cancel_url` `/settings?checkout=canceled#billing`, both from `getAppUrl()`
  - Redirects to the session URL **outside** `try/catch`.
  - Generic "Could not start checkout…" on errors.
- `openBillingPortal()`:
  - not signed in → error
  - no `stripeCustomerId` → "There's no billing account yet…"
  - otherwise creates a portal session with `return_url` `/settings#billing` and redirects
  - generic error on failure
- Returns `{ success: false, error }` on every failure, matching the existing action pattern.

### Feature gating (§7.5–7.7)

Uses `src/lib/billing/usage-limits.ts` from Phase 1; everything is a no-op while `PRO_GATING_ENABLED` isn't `true`.

- **`createItem`** in `src/actions/items.ts`, after validation and before the collection check:
  - item limit reached → `ITEM_LIMIT_ERROR`, and any uploaded file is removed
  - file/image item without Pro access → `UPLOADS_PRO_ERROR` (also as a `file` field error), upload removed
  - a failed lookup → `CREATE_ITEM_ERROR`, upload kept (same as the collection check)
- **`createCollection`** in `src/actions/collections.ts`, after validation: collection limit reached → `COLLECTION_LIMIT_ERROR`; a failed lookup → `CREATE_COLLECTION_ERROR`.
- **`POST /api/upload`**, right after the auth check and before the rate limit: no Pro access → `403` `UPLOADS_PRO_ERROR`, nothing stored in R2. `DELETE /api/upload` stays open.
- **What stays allowed:**
  - editing, deleting, favoriting and pinning, including above the limits
  - existing content over the limit after a downgrade
- **Display:** limit errors use the existing error toasts in `NewItemForm`, `CollectionForm` and the upload UI. No new client error handling is required.

### Settings Billing section (§6.9, §7.8)

- **`BillingSection`** (server, `src/components/settings/`):
  - `<section id="billing">` with `SectionHeader` "Billing" (`CreditCard` icon) and a `Card`
  - shows the current plan badge (Pro / Free)
  - for free users, shows usage: "x / 50 items · y / 3 collections"
- **`BillingActions`** (client):
  - **Free users:** a monthly/yearly `Switch` with prices from `getProPlanPrice`, and an "Upgrade to Pro" button calling `startCheckout`.
  - **Users with a billing account:** a "Manage billing" button calling `openBillingPortal`.
  - **Pending state:** buttons disabled while a call is in flight.
  - **Errors:** `toast.error(result.error)`.
- **`?checkout=success`:** a "Processing your upgrade… refresh in a moment" notice until the user is Pro.
- **`?checkout=canceled`:** a neutral toast.
- **URL handling:** `useSearchParams` is read in a client child inside `<Suspense>`.
- **Placement:** on `/settings` between Editor preferences and Change password, with a matching skeleton block.
- **Layout:** fits at 360px without horizontal overflow.

### Homepage CTA (§7.10)

- `PRO_PLAN.cta.href` in `src/lib/constants/homepage.ts` → `/settings#billing`.
- Remove the "No Stripe checkout yet" comment.
- Signed-out visitors reach sign-in with `callbackUrl` via the proxy.

### Account deletion (§7.9)

- `deleteAccount` in `src/actions/profile.ts` cancels `stripeSubscriptionId` (if any) **before** deleting the user.
  - If the cancel fails, it returns `DELETE_ACCOUNT_ERROR` and doesn't delete.
  - The Stripe customer is kept.
  - The later `customer.subscription.deleted` webhook finds no user and is acknowledged.
- `npm run db:cleanup` refuses to delete users with a `stripeSubscriptionId` and says why.

### Docs

- `CLAUDE.md` Commands: add `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Unit Tests

Mock `@/lib/stripe`, `@/lib/db/*`, `@/lib/auth/session`, `@/lib/rate-limit` and `next/navigation` (`redirect` throws a sentinel). Never call Stripe.

- **`src/lib/billing/webhooks.test.ts`:**
  - checkout completed in subscription mode → sync with `client_reference_id`
  - payment-mode Checkout → ignored
  - subscription `active` / `trialing` / `past_due` → `isPro: true`
  - `canceled` → `isPro: false` and subscription id `null`
  - `unpaid` / `paused` → `isPro: false`
  - lookup by customer id first, then the fallbacks
  - unknown customer → no write and no throw
  - invoice paid / failed → synced via `parent.subscription_details`
  - an invoice with no subscription → ignored
  - Stripe retrieve errors propagate (so the route returns 500)
- **`src/actions/billing.test.ts`:**
  - `startCheckout`: not signed in, invalid period, rate limited, already Pro, success (Checkout params and `redirect` to the session URL), no session URL, Stripe error
  - `openBillingPortal`: not signed in, no customer, success (`return_url`, `redirect`), Stripe error
- **`src/actions/items.test.ts`** (extend): over the item limit → error, no insert, upload removed; file item without Pro access → error, upload removed; gating off → creates as before; limit lookup failure → `CREATE_ITEM_ERROR`, upload kept.
- **`src/actions/collections.test.ts`** (extend): over the limit → error, no insert; gating off → creates; lookup failure → generic error.
- **`src/actions/profile.test.ts`** (extend): the subscription is canceled before the delete; a cancel failure blocks the delete; no subscription → no Stripe call.

## Stripe CLI Testing

Run `npm run dev` and `stripe listen --forward-to localhost:3000/api/webhooks/stripe`, set `PRO_GATING_ENABLED=true`, and use a fresh test user. Full checklist: §9 of the plan.

- **Upgrade:**
  - Settings shows Free with usage and prices.
  - Upgrade monthly → Checkout shows $8/month.
  - Pay with `4242 4242 4242 4242`; events are delivered with 200.
  - After a reload: Pro in the UI and session, and both Stripe ids are stored.
  - Upgrading again is refused.
- **3-D Secure** (`4000 0025 0000 3155`) and **cancel on the Checkout page:** the user stays Free.
- **Portal:**
  - It opens for the right customer and returns to `/settings#billing`.
  - Monthly → yearly keeps Pro.
  - Cancel at period end keeps Pro, and reactivating keeps Pro.
  - An immediate cancel → Free, subscription id cleared, and upgrading again reuses the customer.
- **Failures** (test clock with `4000 0000 0000 0341`):
  - `past_due` keeps Pro.
  - Exhausted retries → canceled → Free.
  - A successful renewal keeps Pro.
- **Webhook robustness:**
  - A bad or missing signature → 400 with no change.
  - `stripe events resend` is harmless.
  - `stripe trigger customer.subscription.updated` for an unknown customer → 200 and a log line.
- **Gating:**
  - The 51st item and the 4th collection are refused with toasts.
  - Uploads are refused with 403 and nothing in R2.
  - Edits still work above the limits.
  - Limits lift after upgrading (reload only).
  - With gating off, nothing is limited.
- **Account delete:** with an active subscription it cancels in Stripe, then deletes. A cancel failure keeps the account.
- **Homepage:** "Upgrade to Pro" → `/settings#billing`, or sign-in with `callbackUrl` when signed out.
- **Pages:** no console errors on `/settings` or `/`.

## Out of Scope

- Live-mode setup and production webhook endpoint (launch task, §8 step 9)
- Storing subscription status, period end or `cancel_at` ("Renews on…" display; optional migration in §11)
- Free trials, Stripe Tax, coupons beyond `allow_promotion_codes`
- Gating AI features, export and custom types (they don't exist yet; they'll call `hasProAccess` when built)
- Optional "PRO" badges in the New item type picker (§7.11)

## Notes

- Can be split into two features if preferred:
  - **2a:** webhook + billing actions + Settings UI
  - **2b:** gating + account delete + homepage CTA
- `isPro` is only ever set by the verified webhook, never by the Checkout success redirect.
- Any test data created in Stripe test mode stays there; the dev Neon branch is the only database touched.
