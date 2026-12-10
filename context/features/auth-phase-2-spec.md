# Auth Credentials - Email/Password Provider

## Overview
Add Credentials provider for email/password authentication with registration.

## Requirements
- Use bcryptjs for hashing (already installed)
- Add password field to User model via migration if not already there
- Update `auth.config.ts` with Credentials provider placeholder
- Update `auth.ts` to override Credentials with bcrypt validation
- Create registration API route at `/api/auth/register`
- Credentials sign-ins must go through the same refresh token flow as GitHub (phase 1). `authorize` only returns the user; the `jwt` callback issues the refresh token

## Registration API Route
`POST /api/auth/register`
- Accept: name, email, password, confirmPassword
- Validate passwords match
- Check if user already exists
- Hash password with bcryptjs
- Create user in database
- Return success/error response

## Notes
### Credentials Provider in Split Pattern
- `auth.config.ts`: Add Credentials provider with `authorize: () => null` placeholder
- `auth.ts`: Override the Credentials provider with actual bcrypt validation logic

### Refresh Tokens with Credentials
- `authorize` validates input with Zod, then calls `bcrypt.compare`. On success it returns `{ id, name, email, image }` only; never return the password hash. On failure it returns `null`, with the same generic error for "no user" and "wrong password" so it doesn't reveal which emails are registered
- No token logic in `authorize`. The phase 1 `jwt` callback sees `user` on sign-in and calls `issueRefreshToken(user.id)`, the same as for GitHub
- Users who signed up through GitHub have no `password`. `authorize` must return `null` for them, not throw
- Registration does **not** sign the user in or issue any tokens. The user signs in afterwards, which starts a fresh token family
- When a password change or reset is added later, it must call `revokeAllUserTokens(userId)` so every other session ends at its next refresh

## Testing
1. Test registration via curl:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"password123","confirmPassword":"password123"}'
```
2. Go to `/api/auth/signin`
3. Sign in with email/password
4. Verify redirect to `/dashboard`
5. Verify GitHub OAuth still works
6. After a credentials sign-in, verify a `refresh_tokens` row exists for that user and that rotation works the same way as in phase 1, testing steps 5–8
7. Sign in with the wrong password, and again with an unknown email. Verify both give the same generic error and create no `refresh_tokens` row

## References
- Credentials provider: https://authjs.dev/getting-started/authentication/credentials