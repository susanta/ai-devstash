# Fix: Auth Refresh Token Follow-ups

## Overview

Follow-up fixes that were found in the Auth Phase 1 and Phase 2 reviews and deferred until after Auth Phase 3. Do these after phase 3 is complete.

## Status of Review Findings

| # | Finding | Status |
| --- | --- | --- |
| 1 | Proxy matcher only covers `/dashboard/*` | Fixed: catch-all matcher, `PROTECTED_PATH_PREFIXES` in `src/lib/auth/routes.ts` |
| 2 | `replacedByCiphertext` kept after the grace window | Not fixed |
| 3 | Expired rows deleted, so very old reused tokens don't revoke the family | Accepted (no fix) |
| 4 | Lost `Set-Cookie` after a rotation can trigger reuse detection | Accepted (no fix) |
| 5 | Dashboard and sidebar use the demo user (`getCurrentUser()`) | Covered by Auth Phase 3 (sidebar) |
| 6 | Goal said `next-auth@5` "not beta", but no stable v5 exists | Fixed: pinned `5.0.0-beta.32` |
| 7 | (Phase 2) Email lookups are case-sensitive against GitHub-stored emails | Not fixed |
| 8 | (Phase 2) No rate limiting on sign-in or register | Fixed: Upstash sliding-window limits on sign-in, register, forgot/reset password and resend verification (`src/lib/rate-limit.ts`); change password still has none |
| 9 | (Phase 2) Password max is 72 characters, but bcrypt's limit is 72 bytes | Not fixed (nit) |
| 10 | (Phase 2) First unknown-email login per server start is slower (dummy hash created lazily) | Not fixed (nit) |
| 11 | (Phase 2) Register 409 reveals that an email is registered | Accepted (spec requires the check) |
| 12 | (Phase 2) Same email via GitHub and credentials gives `OAuthAccountNotLinked` | Accepted (safe default) |

## Requirements

### 1. Widen the proxy matcher (important)

**Problem:** `src/proxy.ts` only runs on the routes listed in its matcher (after phase 3: `/dashboard/:path*`, `/profile/:path*`, `/sign-in`, `/register`). A server component outside that path (for example `/profile` or `/items/*`) that calls `auth()` will rotate the refresh token in the DB, but it can't write the new cookie. About 30 s later (`REFRESH_REUSE_GRACE_MS`) the browser presents the old token, reuse detection fires, and the user is signed out.

**Fix:**
- Run the proxy on all app routes except `api`, `_next/static`, `_next/image`, `favicon.ico` and static files, so rotation always happens where the cookie can be written
- Keep the redirect rules from phase 3: protected routes (`/dashboard/*`, `/profile`, `/items/*`, `/collections/*`) redirect to `/sign-in` (with `?error=SessionExpired` on `RefreshTokenError`). Public routes (`/`, `/sign-in`, `/register`) pass through
- Define the protected path prefixes as a constant, not inline

### 2. Clear `replacedByCiphertext` after the grace window (minor)

**Problem:** the encrypted successor stays in `refresh_tokens` after the grace window. It can't be used then, but it's unnecessary data at rest.

**Fix:**
- In `deleteStaleTokens` (`src/lib/auth/refresh-tokens.ts`), also set `replacedByCiphertext = null` for the user's rows where `replacedAt < now - REFRESH_REUSE_GRACE_MS`

### 3. Case-insensitive email lookups (minor)

**Problem:** register and credentials sign-in lowercase the email, but the GitHub adapter stores emails as GitHub sends them. A mixed-case GitHub email can't use email/password sign-in, and registering with it would create a second user. All dev users are lowercase today.

**Fix:**
- In `authorizeCredentials` (`src/lib/auth/credentials.ts`) and the register route's existing-user check, use `findFirst({ where: { email: { equals: email, mode: "insensitive" } } })`

### 4. Rate limiting on sign-in and register (before launch)

**Problem:** nothing slows down password guessing or mass registration.

**Fix:**
- Add per-IP and per-email rate limiting to `/api/auth/register` and the credentials callback. Choose the store (Upstash, DB table, etc.) when this is picked up

### 5. Byte-based password max length (nit)

**Problem:** `PASSWORD_MAX_LENGTH = 72` counts characters, but bcrypt truncates at 72 bytes, so multi-byte passwords can be silently truncated.

**Fix:**
- In `src/lib/validations/auth.ts`, add a refine that checks `new TextEncoder().encode(password).length <= 72`

### 6. Precompute the dummy hash (nit)

**Problem:** `verifyPassword` (`src/lib/auth/password.ts`) creates the dummy hash on first use, so the first failed login for an unknown email after a server start takes about one extra bcrypt run.

**Fix:**
- Replace the lazy dummy hash with a hard-coded bcrypt hash constant (12 rounds) generated once

## Testing

1. Sign in, go to a protected page outside `/dashboard` (for example `/profile`). Temporarily set `ACCESS_TOKEN_TTL_MS` to 30 s, wait more than 60 s, then navigate between `/profile` and `/dashboard`. Verify you stay signed in and no "Refresh token reuse detected" warning is logged
2. Verify `/`, `/sign-in` and `/register` still load without a session
3. After a rotation plus a new sign-in (which runs cleanup), verify old replaced rows have `replacedByCiphertext = NULL` (Neon MCP, `development` branch)
4. Register `Mixed@Case.com`, then sign in as `mixed@case.com`. Registering `MIXED@case.com` again returns 409
5. Restore `ACCESS_TOKEN_TTL_MS`, run `npm run build` and `npm run lint`

## References

- Auth Phase 1 spec: `context/features/auth-phase-1-spec.md`
- Auth Phase 3 spec: `context/features/auth-phase-3-spec.md`
