# Auth UI - Sign In, Register & Sign Out

## Overview

Replace NextAuth default pages with custom UI. Update user icon, email and username in bottom of sidebar.

## Requirements

### Sign In Page (`/sign-in`)

- Email and password input fields
- "Sign in with GitHub" button
- Link to register page
- Form validation and error display
- Show a "Your session has expired, please sign in again" message when it is reached with `?error=SessionExpired` (refresh failed, or the token family was revoked)

### Register Page (`/register`)

- Name, email, password, confirm password fields
- Form validation (passwords match, email format)
- Submit to `/api/auth/register`
- Redirect to sign-in on success

### Bottom Of Sidebar

- Display user avatar (GitHub image or initials fallback)
- Display user name
- Dropdown/up on avatar click with "Sign out" link
- Clicking on the icon should go to "/profile"

## Notes

### Avatar Logic

- If user has `image` (from GitHub): use that
- Otherwise: generate initials from name (e.g., "Susanta Paul" → "SP")

### Initials Component

Create a reusable avatar component that handles both cases.

### Refresh Token Integration

- Set `pages.signIn: '/sign-in'` in `auth.config.ts` now that the custom page exists. This replaces phase 1's use of the default page
- Update the proxy redirect: when `req.auth?.error === 'RefreshTokenError'`, redirect to `/sign-in?error=SessionExpired&callbackUrl=<path>`. Unauthenticated users still go to `/sign-in?callbackUrl=<path>`
- Let `/sign-in` and `/register` through the proxy without auth. Redirect signed-in users with a valid session away from them to `/dashboard`
- "Sign out" calls the `signOut()` server action, not a plain link. That fires `events.signOut`, which revokes the refresh token family in the DB, and then redirects to `/sign-in`
- Sidebar user data comes from `auth()` in a server component (`session.user`). Never read or pass `refreshToken` to the client

## Testing

1. Go to `/sign-in` - verify custom page renders
2. Sign in with GitHub - verify flow works
3. Sign in with email/password - verify flow works
4. Verify avatar shows in top bar (GitHub image or initials)
5. Click avatar - verify dropdown appears
6. Click "Sign out" - verify logout and redirect
7. Go to `/register` - create new account - verify redirect to sign-in
8. After sign out, verify the user's refresh token family has `revokedAt` set, and that going back to `/dashboard` redirects to `/sign-in`
9. Revoke the family manually (Neon MCP, `development` branch). Wait for the access window to expire, then navigate. Verify the redirect to `/sign-in?error=SessionExpired` and that the message shows
