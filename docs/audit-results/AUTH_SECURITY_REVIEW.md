# Auth Security Review

**Last audit:** 2026-12-13
**Scope:** `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/lib/auth/**`, `src/lib/validations/auth.ts`, `src/lib/email/**`, `src/lib/app-url.ts`, `src/actions/auth.ts`, `src/actions/profile.ts`, `src/app/api/auth/**`, `src/app/(auth)/**`, `src/app/profile/**`, `src/components/auth/**`, `src/components/profile/**`, `src/lib/db/users.ts`, `prisma/schema.prisma`, `next.config.ts`, `scripts/cleanup-users.ts`, `context/fixes/auth-refresh-token-followups.md`
**Summary:** 0 Critical, 0 High, 0 Medium, 2 Low. The custom auth code is solid: tokens are CSPRNG and hashed at rest, reset and refresh tokens are consumed atomically, and no account takeover or auth bypass was found. Only defense-in-depth gaps remain.

## Findings

### [LOW] Server actions and profile page ignore `session.error`
- **Location:** `src/actions/profile.ts:28-31`, `src/app/profile/page.tsx:16-18`
- **Issue:** When refresh-token rotation fails (family revoked after a password reset or change, reuse detected, or expired), the `jwt` callback keeps `token.id` and only sets `token.error` (`src/auth.ts:23-25`, `src/auth.ts:63`). `session()` still copies `token.id` into `session.user.id`. `proxy.ts:16` correctly treats `req.auth.error` as signed out. But `getSessionUserId()` and `ProfileContent` only check `session?.user?.id`, so they accept an errored (revoked) session. The proxy is the only thing enforcing revocation for these paths.
- **Scenario:** A user resets their password after losing a device. The thief's refresh family is revoked. After the 15-minute access window, the thief's session carries `error: "RefreshTokenError"` but a valid `id`. Server action POSTs to `/profile` go through the proxy matcher and are redirected, so this is not exploitable today. If the proxy is skipped, misconfigured, or the matcher is narrowed later, `changePassword` and `deleteAccount` would still run for the revoked session. I did not confirm whether a Next.js server action ID can be invoked through a different route's POST.
- **Fix:**
  ```ts
  async function getSessionUserId(): Promise<string | null> {
    const session = await auth();
    if (!session?.user?.id || session.error) return null;
    return session.user.id;
  }
  ```
  Apply the same `session.error` check in `ProfileContent`, or move this into a shared helper.
- **Reference:** Not applicable (project logic).

### [LOW] No rate limit on change password; forgot-password and resend rely on a racy per-email cooldown
- **Location:** `src/actions/profile.ts:37-83`, `src/actions/auth.ts:109-166`, `src/lib/auth/password-reset.ts:60-70`, `src/lib/auth/email-verification.ts:59-69`
- **Issue:** The change-password action lets a signed-in user try the current password an unlimited number of times (bcrypt cost 12 is the only brake). Forgot-password and resend verification have a 60 s cooldown per email, but it is a read-then-write check (`findFirst`, then `sendPasswordResetEmail`). Concurrent requests all see "no recent token" and all send an email. Each send replaces the previous token. There is no per-IP limit. `context/fixes/auth-refresh-token-followups.md` #8 covers only sign-in and register, so these endpoints are not tracked.
- **Scenario:** (a) An attacker with a stolen session (for example on a shared computer) uses `changePassword` to guess the account's real password, to reuse it elsewhere. (b) An attacker fires parallel requests for one registered email and sends several reset emails at once. Each send invalidates the previous link, so the victim's link may stop working, and this spends the Resend quota. Impact is limited because (a) needs an existing session and (b) needs a registered email.
- **Fix:** Add per-user and per-IP rate limiting (Upstash or a DB table) to `changePassword`, `requestPasswordReset` and `resendVerificationEmail`, in the same work as tracked item #8. Make the cooldown atomic, for example by creating the token in one transaction that also checks for a recent row.
- **Reference:** Not applicable.

## Known / Tracked

From `context/fixes/auth-refresh-token-followups.md` (all still present in the code):

- #2 `replacedByCiphertext` is kept after the grace window. Not fixed. The row is unusable after 30 s, so this is data at rest only (`src/lib/auth/refresh-tokens.ts:34`).
- #3 and #4 Reuse of very old expired tokens and a lost `Set-Cookie` after rotation. Accepted.
- #7 Email lookups are case-sensitive for GitHub-created users (`src/lib/auth/credentials.ts:20`). Not fixed.
- #8 No rate limiting on sign-in and register. Not fixed (deferred before launch).
- #9 Password max is 72 characters, but bcrypt truncates at 72 bytes (`src/lib/validations/auth.ts:5-19`). Not fixed. Multi-byte passwords are silently truncated, which weakens only the user's own password.
- #10 The dummy hash is created lazily, so the first unknown-email sign-in after a start is slower (`src/lib/auth/password.ts:19`). Not fixed.
- #11 Register 409 reveals that an email is registered (`src/app/api/auth/register/route.ts:59`). Accepted. Because of this, timing differences in resend and forgot-password (an email is only sent for real accounts) reveal nothing new, so they are not reported separately.
- #12 `OAuthAccountNotLinked` for the same email via GitHub and credentials. Accepted (safe default).

## Passed Checks

- ✅ Password hashing is bcryptjs with 12 rounds — `src/lib/auth/password.ts:3-9`
- ✅ The password hash never reaches the client. The profile query strips it and returns only `hasPassword`; `authorize` returns only id, name, email and image — `src/lib/db/users.ts:17-26`, `src/lib/auth/credentials.ts:30`
- ✅ Sign-in timing: a dummy bcrypt compare runs for unknown emails and for GitHub-only accounts — `src/lib/auth/password.ts:16-22`
- ✅ Sign-in does not reveal whether an email exists. Every failure is "Invalid email or password"; `EmailNotVerifiedError` is thrown only after a correct password — `src/lib/auth/credentials.ts:16-31`, `src/actions/auth.ts:62-70`
- ✅ Resend verification and forgot password return the same message for every email, and do not send to accounts without a password — `src/actions/auth.ts:109-166`
- ✅ Verification and reset tokens use `randomBytes(32)` (256 bits). Only the SHA-256 hash is stored and lookups are by hash — `src/lib/auth/email-verification.ts:35-43`, `src/lib/auth/password-reset.ts:35-46`
- ✅ New tokens replace old ones in the same transaction — `src/lib/auth/email-verification.ts:37-46`, `src/lib/auth/password-reset.ts:38-47`
- ✅ Expiry is checked on the server (24 h for verification, 60 min for reset) and expired rows are deleted — `src/lib/auth/email-verification.ts:78-81`, `src/lib/auth/password-reset.ts:101-104`
- ✅ Email and reset tokens cannot be swapped. Reset tokens use a `password-reset:` identifier prefix and each verifier rejects the other's prefix. `z.email` does not allow `:` in an address, so a user cannot register an email that collides with the prefix — `src/lib/auth/email-verification.ts:76`, `src/lib/auth/password-reset.ts:26-28,73-78`
- ✅ Email verification is single use. The delete and the user update run in one transaction, and a concurrent second use still ends in a harmless success — `src/lib/auth/email-verification.ts:83-99`
- ✅ Reset is atomic. In one transaction it deletes the token (`count === 0` fails the second submit), updates the password, marks the email verified and revokes all refresh tokens — `src/lib/auth/password-reset.ts:109-132`
- ✅ The reset email address comes from the stored token, not from the form — `src/lib/auth/password-reset.ts:106`
- ✅ The reset page checks the token without consuming it, and sends `Referrer-Policy: no-referrer` on `/reset-password` — `src/app/(auth)/reset-password/page.tsx:20-29`, `next.config.ts:16-23`. The verify link redirects to a page whose URL carries no token — `src/app/api/auth/verify-email/route.ts:25-27`
- ✅ Links are built from `APP_URL` and never from the Host header. Production throws if it is unset — `src/lib/app-url.ts:7-15`
- ✅ `EMAIL_VERIFICATION_ENABLED` is disabled only by the exact value `false`, so a typo cannot turn it off — `src/lib/auth/email-verification.ts:26-28`
- ✅ Email templates escape the user-supplied name and URLs — `src/lib/email/templates/escape-html.ts`
- ✅ Change password gets the user id from `auth()` and fails when there is no session. It requires and verifies the current password, validates the new one with Zod, and revokes refresh tokens in a transaction before signing out — `src/actions/profile.ts:37-83`
- ✅ Delete account gets the id from the session and has a UI confirmation dialog. It blocks the demo user and removes verification and reset tokens along with the user in one transaction. User data is removed by schema cascades. It then signs out — `src/actions/profile.ts:89-115`, `src/components/profile/DeleteAccountDialog.tsx`, `prisma/schema.prisma`
- ✅ `/profile` is protected by the proxy (`PROTECTED_PATH_PREFIXES`) and by a page-level `auth()` check — `src/proxy.ts`, `src/lib/auth/routes.ts:14-20`, `src/app/profile/page.tsx:16-21` (see the Low finding above for the `session.error` gap)
- ✅ Refresh tokens are 256-bit CSPRNG and stored as SHA-256 hashes. Rotation is an atomic compare-and-set (`replacedAt: null`). Reuse after the 30 s grace window revokes the whole family. Idle expiry is 7 days and absolute expiry is 30 days. The successor is AES-256-GCM encrypted with an HKDF-derived key. Sign-out revokes the family — `src/lib/auth/refresh-tokens.ts:106-144`, `src/lib/auth/tokens.ts`, `src/auth.ts:74-80`
- ✅ Revocation takes effect after at most the 15-minute access window. The `jwt` callback re-rotates after expiry, and the proxy treats `session.error` as signed out — `src/auth.ts:63-66`, `src/proxy.ts:16`
- ✅ Redirect targets: `getSafeCallbackUrl` rejects absolute, `//` and `/\` URLs. Auth.js's default redirect callback only allows same-host URLs. The proxy builds callbackUrl from `pathname + search` — `src/lib/auth/routes.ts:28-34`, `src/proxy.ts:26-27`
- ✅ The sign-in page maps the `error` query parameter to fixed messages, so there is no reflection — `src/app/(auth)/sign-in/page.tsx:16-28`
- ✅ Register validates input with Zod (email normalized, 8-72 character password), handles the P2002 race, and does not auto sign in — `src/app/api/auth/register/route.ts`
- ✅ `scripts/cleanup-users.ts` is a dry run by default, requires `--confirm`, refuses `NODE_ENV=production`, aborts if the demo user is missing, and preserves the demo user
- ✅ NextAuth-owned protections (CSRF, cookies, JWT encryption, OAuth state/PKCE) are not overridden by project code — `src/auth.ts`, `src/auth.config.ts`
