# Stripe Integration Phase 1: Core Infrastructure

## Overview

Lay the groundwork for DevStash Pro subscriptions ($8/month, $72/year) without touching any user-facing flow. Add:

- the Stripe SDK and a server-only client
- billing period and price helpers
- billing database queries
- Stripe customer creation
- the free-tier **usage-limits** module
- `isPro` in the session

Everything in this phase can be built and unit-tested without the Stripe CLI or a webhook. Phase 2 (`stripe-phase-2-spec.md`) wires it into Checkout, webhooks, gating and the UI.

Reference: `docs/stripe-integration-plan.md` (section numbers below point there).

## Requirements

### Dependencies and environment

- `npm install stripe` (server SDK only; no `@stripe/stripe-js`)
- Document the Stripe variables in `.env.example` with comments (§7.12):
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PUBLISHABLE_KEY` (noted as unused by hosted Checkout)
  - `STRIPE_WEBHOOK_SECRET`
  - `STRIPE_PRICE_ID_MONTHLY`
  - `STRIPE_PRICE_ID_YEARLY`
- Add `PRO_GATING_ENABLED` (off unless exactly `true`, trimmed and case-insensitive). Per the spec, all features stay open during development.
- No database migration: `User` already has `isPro`, `stripeCustomerId` and `stripeSubscriptionId`.

### Stripe client: `src/lib/stripe.ts` (§6.1)

- `getStripe()`:
  - lazy, cached client
  - throws a clear error when `STRIPE_SECRET_KEY` is unset
  - uses the SDK's pinned API version
  - `maxNetworkRetries: 2`
  - `appInfo: { name: "DevStash" }`
- `getStripeWebhookSecret()`: throws when `STRIPE_WEBHOOK_SECRET` is unset.
- Same pattern as `src/lib/r2.ts`.

### Plans: `src/lib/billing/plans.ts` (§6.2)

- `isBillingPeriod(value)`: type guard over `BILLING_PERIODS` from `src/lib/pricing.ts`.
- `getPriceId(period)`: reads `STRIPE_PRICE_ID_MONTHLY`/`YEARLY` (trimmed), and throws naming the missing variable.
- `isProSubscriptionStatus(status)`: `active`, `trialing` and `past_due` grant Pro; every other status doesn't.

### Usage limits: `src/lib/billing/usage-limits.ts` (§6.3, called "gating" in the plan)

- `isProGatingEnabled()`
- `isOverLimit(count, limit, isPro)`: a pure rule; `!isPro && count >= limit`
- `hasProAccess(userId)`:
  - `true` while gating is off
  - otherwise `getUserIsPro(userId)` (reads the DB, never the session)
- `getItemLimitError(userId)` / `getCollectionLimitError(userId)`:
  - return `null` when the user may create another item or collection, otherwise the message
  - use `getItemStats` / `getCollectionStats` and `FREE_ITEM_LIMIT = 50` / `FREE_COLLECTION_LIMIT = 3`
- Exported message constants:
  - `ITEM_LIMIT_ERROR`: "Free plan limit reached: 50 items. Upgrade to Pro for unlimited items."
  - `COLLECTION_LIMIT_ERROR`: same wording for 3 collections
  - `PRO_FEATURE_ERROR`
  - `UPLOADS_PRO_ERROR`: "File and image uploads are a Pro feature."
- This phase **only creates** the module. Nothing calls it until Phase 2.

### Billing queries: `src/lib/db/billing.ts` (§6.4)

- `getBillingUser(userId)`: id, email, name, isPro, stripeCustomerId, stripeSubscriptionId.
- `saveStripeCustomerId(userId, customerId)`: sets it only when it's still null (`updateMany`), then returns the id actually stored.
- `findUserIdByCustomerId(customerId)`.
- `updateUserSubscription(userId, { isPro, stripeCustomerId, stripeSubscriptionId })`: owner-scoped `updateMany`, and returns whether a row matched.

### Stripe customers: `src/lib/billing/customers.ts` (§6.5)

- `getOrCreateStripeCustomer(userId)`:
  - returns the stored id, or creates a customer
  - the new customer gets the user's email, name and `metadata.userId`, with idempotency key `devstash-customer-<userId>`
  - saves it with `saveStripeCustomerId`
  - throws when the user doesn't exist or the save fails

### Session: `isPro` (§7.2, §7.3)

- `src/auth.ts`: a `withIsPro(token)` helper re-reads `isPro` from the DB on every JWT validation. This is the brief's workaround, because `trigger === "update"` doesn't pick up webhook changes.
  - uses `token.id` (this app's id field, not `token.sub`)
  - skips tokens with `token.error`
  - applies on sign-in, inside the access window and after rotation
  - refresh-token rotation stays unchanged
- `session` callback: `session.user.isPro = token.isPro ?? false`.
- `src/types/next-auth.d.ts`: add `Session.user.isPro: boolean` and `JWT.isPro?: boolean`.
- Server-side checks keep using `getUserIsPro` (DB). The session value is for display and client components.

### Rate limit (§7.4)

- Add a `checkout` action to `src/lib/rate-limit.ts`: 10 per hour, keyed by user id. It's used in Phase 2.

## Unit Tests

All tests sit next to the code, mock external boundaries (`@/lib/prisma`, `@/lib/db/*`, `@/lib/stripe`) with `vi.hoisted` + top-level `vi.mock`, and never call Stripe or the database.

**`src/lib/billing/usage-limits.test.ts`** (required):

- `isProGatingEnabled`: `"true"`, `" TRUE "` → on; unset, `""`, `"false"`, `"yes"` → off
- `isOverLimit`: below the limit, at it and over it for free users; always false for Pro
- `hasProAccess`: gating off → true without a DB call; gating on → returns `getUserIsPro`
- `getItemLimitError`:
  - gating off → null
  - Pro → null (stats not queried)
  - free with 49 items → null
  - free with 50 items → `ITEM_LIMIT_ERROR`
  - free with 60 items (over the limit after a downgrade) → `ITEM_LIMIT_ERROR`
- `getCollectionLimitError`: the same cases with 2, 3 and 5 collections
- Errors from the stats or Pro lookups propagate (callers handle them)

**`src/lib/billing/plans.test.ts`:**

- `isBillingPeriod`: `monthly`, `yearly`, `weekly`, `""`, `null`, `1`
- `getPriceId`: returns the trimmed env value; throws naming the variable when unset or blank
- `isProSubscriptionStatus`: each Stripe status (`active`, `trialing`, `past_due` → true; `canceled`, `unpaid`, `incomplete`, `incomplete_expired`, `paused` → false)

**`src/lib/billing/customers.test.ts`:**

- Stored id is returned with no Stripe call.
- A new customer is created with email, name, `metadata.userId` and the idempotency key, then saved.
- Race: another id is already stored, so the stored id is returned.
- A missing user throws.
- A failed save throws.

**`src/lib/db/billing.test.ts`:**

- `saveStripeCustomerId` only updates when the id is null.
- `updateUserSubscription` returns false when no row matched.

**Session:** the JWT and session callbacks live in `src/auth.ts` and aren't unit-tested (consistent with the existing setup). Cover them in the manual check below.

## Manual Check

- `npm test`, `npm run lint` and `npm run build` pass.
- Sign in as the demo user, then set `isPro = true` on the **development** Neon branch. A reload shows the PRO badge in the user menu, and `session.user.isPro` is true. Set it back to `false` afterwards.
- With `PRO_GATING_ENABLED` unset, nothing in the app behaves differently from before.

## Out of Scope (Phase 2)

- Checkout and Billing Portal server actions
- Webhook route and event handling
- Applying usage limits in `createItem`, `createCollection` and `POST /api/upload`
- Settings Billing section and homepage CTA change
- Canceling subscriptions on account delete
- Stripe Dashboard webhook setup and Stripe CLI testing

## Notes

- Inline values from the plan's open decisions (§11): `past_due` counts as Pro, no free trial, no tax, demo user stays Free.
- Use the API version pinned by the installed `stripe` package. In it, subscription period fields live on subscription items. Phase 1 doesn't read them.
