# Platform Auth & Users — Design

Date: 2026-12-12
Status: Approved v3 (v2 + JWT access tokens / rotating refresh tokens, browser-only)


> **Layout update (2026-12-12, user decision):** code is grouped per resource:
> `platform/<resource>/contracts/{requests,responses,errors}.ts` = request bodies,
> response shapes, and problem errors, one file per kind and only the kinds a resource
> has (errors import nothing else from the platform); `platform/<resource>/routes.ts` = only
> the HttpApiGroups (client-safe, no server imports); `platform/<resource>/handlers/<name>.ts`
> = one handler per file, with `handlers/index.ts` binding routes to handlers
> (`HttpApiBuilder.group`); `platform/auth/services/*` = Password, AccessTokens,
> RefreshTokens, AuthTokens, RateLimiter; `platform/auth/security.ts` = cookie
> schemes, CurrentUser, Authentication, BasicLogin (errors come from contracts/errors.ts). Tests live in
> `<folder>/__tests__/`. `me` moved from `/auth/me` to
> **`/api/platform/v1/users/me`** (group `platformUsers`). Records are **`Model.Class`
> models** in `platform/<resource>/models/` (`User`, `RefreshToken`; later `Post`,
> `Profile`, `AuthToken`), with `SqlModel.makeRepository` for CRUD; the SQL client
> maps snake_case columns ↔ camelCase fields. API responses are the model's
> `.json` variant, so the public user is `{ id, email, emailVerifiedAt, createdAt }`
> (**`emailVerifiedAt: string | null` replaces `emailVerified: boolean`**; read
> `emailVerified === true` below as `emailVerifiedAt !== null`). Where paths below say
> `auth/api.ts`/`auth/handlers.ts`/`auth/<service>.ts`, read them as these
> per-resource equivalents.

## Intent

The nauilabs suite is one Effect HTTP backend (`apps/backend`) serving several
apps (`app1`, `tangent`, more to come). Today there is no identity: Tangent's
`NewPost` takes `authorId` from the request body (`TODO(auth)`), and all data
lives in in-memory layers that reset on restart.

We want people to **sign up once and be the same person across every app in the
suite**, while each app keeps its own app-specific profile data. This first cut
is the identity foundation: email + password signup/login, JWT access + refresh tokens, email
verification, password reset, rate limiting, and wiring Tangent to the real
logged-in user.

## Goals

- Suite-wide identity: one `users` record and one login for all apps.
- Email + password signup and login.
- **JWT access token + rotating refresh token**, both in httpOnly cookies (browser
  clients only). Access tokens are verified without a DB lookup.
- A `CurrentUser` service that any app endpoint can require; app handlers never
  touch passwords or sessions.
- Passport-style pluggable strategies, implemented natively with Effect v4's
  `HttpApiSecurity` + `HttpApiMiddleware` (not the `passport` npm package).
- Per-app profiles, starting with Tangent (`handle`, `displayName`).
- Persistent storage (SQLite) replacing in-memory layers for users, refresh tokens,
  Tangent profiles and Tangent posts.
- New URL layout with per-app versioning.
- Email verification and password reset via single-use emailed tokens.
- Rate limiting on login, signup, and the email-sending endpoints.
- A `Mailer` service; this iteration ships only a dev mailer (console + outbox
  table). Real delivery is a later layer swap.
- Storage on Bun's SQLite now, written so moving to Postgres is a config and
  layer change (see Database portability).

## Non-goals (this iteration)

- OAuth / social login (Google, GitHub). The design must leave room for it as an
  additional strategy, but none is built.
- Change email / change password while logged in.
- Real email delivery (Resend, SendGrid, etc.).
- Account lockout (rate limits slow attackers down; they never lock the owner out).
- Roles, permissions, admin.
- Actually running on Postgres. Only portability is in scope.
- **Non-browser clients** (mobile, CLI): tokens in JSON bodies and
  `Authorization: Bearer`. That's a separate follow-up, added as another security
  scheme on the same middleware.
- **Any front-end work.** `apps/web/tangent` is untouched; signup/login/handle
  screens are a follow-up. The API is exercised via `/api/docs` and tests.
- CORS and CSRF tokens (see Deployment assumption).

## Anti-goals

- Per-app user accounts or duplicated auth code per app.
- App-specific fields on the shared `users` record.
- Passwords, access tokens, or refresh tokens appearing in logs, response bodies,
  or OpenAPI examples. Tokens travel only in cookies.
- Tokens readable by page JavaScript (no `localStorage`, no non-httpOnly cookies).
- Credentials sent on every request (HTTP Basic on all routes).
- A browser-native Basic-auth popup (never send `WWW-Authenticate: Basic`).

## Approaches considered

1. **Fully per-app auth** — each app owns users/sessions. Isolated, but N copies
   of security-critical code and N accounts per person. Rejected.
2. **Fully shared auth + users** — one module, but app-specific fields pile onto
   `users`. Rejected.
3. **Shared identity + per-app profiles** — **chosen.** Platform owns identity and
   sessions; each app owns a profile keyed by `userId`. Matches the existing
   `modules/<app>` pattern.

Strategy mechanism:

- **`passport` npm package** — Express-bound (`req.login`, `express-session`);
  needs an adapter layer on Effect's HTTP server. Rejected.
- **Native Effect strategies** — **chosen.** `HttpApiSecurity` schemes play the
  role of Passport strategies, `HttpApiMiddleware.Service` plays
  `passport.authenticate`, and a provided `CurrentUser` replaces `req.user`.
  Security schemes are part of the contract, so they appear in OpenAPI/Scalar,
  and missing auth middleware is a compile error.

## URL layout

```
/api/platform/v1/auth/signup     POST   public
/api/platform/v1/auth/login      POST   security: basic
/api/platform/v1/auth/refresh    POST   public (reads refresh cookie)
/api/platform/v1/auth/logout     POST   public (reads refresh cookie)
/api/platform/v1/users/me        GET    security: access cookie
/api/platform/v1/auth/verify-email              POST  public, { token }
/api/platform/v1/auth/verify-email/resend       POST  security: access cookie
/api/platform/v1/auth/password-reset/request    POST  public, { email }
/api/platform/v1/auth/password-reset/confirm    POST  public, { token, newPassword }
/api/tangent/v1/...              per-app, independently versioned
/api/app1/v1/...
/health                          infra, unversioned
/api/docs, /api/openapi.json     unchanged
```

Each module's `HttpApi` owns its `/<app>/v<n>` prefix (e.g. `TangentApi` →
`.prefix("/tangent/v1")`, platform → `.prefix("/platform/v1")`); the root
`api.ts` adds only `/api` above the apps and keeps `HealthApi` below the prefix.
This replaces today's single global `/api/v1`.

## Deployment assumption *(builder call, revisit with the UI)*

Web apps and the API are served from **one origin**: a Vite `/api` proxy to the
backend in dev, and a single domain routing `/api` to the backend in production.
So no CORS is configured, the cookie has no `Domain`, and `SameSite=Lax` is the
CSRF defense. Moving to per-app subdomains later would require a cookie
`Domain`, credentialed CORS with an allowlist, and CSRF tokens.

## Auth flow

**Signup** — `POST /api/platform/v1/auth/signup`, JSON `{ email, password }`.
- `email`: trimmed, lowercased, basic format check, unique.
- `password`: minimum 8 chars, maximum 128 (the cap prevents hashing DoS).
- Hash with `Bun.password.hash` (argon2id default).
- On success: create user (unverified), issue tokens (see Tokens), send a
  verification email, return `201` + `User` (log the user straight in).
- Duplicate email → `409` problem (`EmailTaken`).

**Login** — `POST /api/platform/v1/auth/login` with `Authorization: Basic`.
- `BasicLogin` middleware (`security: { basic: HttpApiSecurity.basic }`) decodes
  credentials, looks up the user by lowercased email, and verifies with
  `Bun.password.verify`. It provides `CurrentUser`.
- Unknown email and wrong password both → the same `401 InvalidCredentials`
  problem. When the email is unknown, still run a dummy verify against a fixed
  hash so response timing doesn't reveal which emails exist.
- Handler issues tokens (a new refresh-token family), then returns `User`.
- The 401 must **not** carry `WWW-Authenticate: Basic`.

**Authenticated requests** — `Authentication` middleware with
`security: { access: HttpApiSecurity.apiKey({ in: "cookie", key: "access_token" }) }`.
- Verifies the JWT (signature, `alg` = HS256 only, `iss`, `aud`, `exp`) with
  **no DB lookup**. If it's missing, malformed or expired → `401 Unauthorized`.
  The browser client's job on a 401 is to call `/auth/refresh` once and retry.
- Provides `CurrentUser = { userId }`, nothing more. Anything that needs user
  data (`/me`, verified checks) loads it from `Users`. *(Builder call: keeps the
  JWT minimal, and verification status is never stale.)*
- Future OAuth or bearer strategies are added as more entries in this
  `security` record.

**Refresh** — `POST /auth/refresh`, public, reads the `refresh_token` cookie.
Rotates it (see Tokens). On success it sets new access and refresh cookies and
returns `204`. On failure it returns `401 InvalidRefreshToken` and clears both
cookies.

**Logout** — public endpoint that reads the refresh cookie itself: revokes that
token's whole family if one exists, clears both cookies, and always returns `204`
(idempotent). The access token stays cryptographically valid until it expires
(≤15 min), but the cookie is gone from the browser. *(Builder call.)*

**Public routes** (e.g. `GET /posts`) ignore the access cookie entirely; a bad
or expired cookie never fails them. An optional-auth middleware is deferred until
a feature needs it (e.g. "liked by me"). *(Builder call.)*

**Me** — loads and returns the `CurrentUser`'s `User` (includes `emailVerified`).

## Email verification

- `users.email_verified_at` (nullable). The public `User` exposes
  `emailVerified: boolean`.
- Signup issues a `verify_email` token (24h) and mails a link containing it.
  The link targets a future UI route (`APP_BASE_URL` + `/verify-email?token=…`).
  Until the UI exists, the token is used directly via the API.
- `POST /verify-email { token }`: if the token is valid, unexpired, unused and of
  purpose `verify_email`, set `email_verified_at`, mark the token used, and return
  `204`. Otherwise return `400 InvalidToken`, with one error for every failure
  reason. Verifying an already-verified account with a valid token is a no-op `204`.
- `POST /verify-email/resend` (authenticated): if the account is already verified,
  return `204` and send nothing. Otherwise invalidate the user's previous
  unused `verify_email` tokens and send a new one.
- **What unverified users can't do:** create a Tangent profile, post, or like
  (`403 EmailNotVerified`). They can log in, read, and use `/me`.
  Enforcement lives in a `RequireVerified` check that apps opt into, not in
  `Authentication` itself.

## Password reset

- `POST /password-reset/request { email }` **always returns `202`**, whether or
  not the email exists, so it can't be used to discover accounts. If the user
  exists, invalidate their previous unused `password_reset` tokens, issue a new
  one (1h), and mail it.
- `POST /password-reset/confirm { token, newPassword }`: validate the token
  (purpose `password_reset`). Then, in **one transaction**: set the new hash, mark
  the token used, and **revoke all of that user's refresh-token families**.
  Return `204`; the user logs in again. Outstanding access tokens expire within
  15 min. A completed reset also counts as email verification (they
  proved they own the inbox), so set `email_verified_at` if it's null.
- `newPassword` follows the signup password rules.

## Auth tokens

One table serves both flows (and future magic links):

- Token: 32 random bytes, base64url. Stored as SHA-256, like refresh tokens.
- Columns: `purpose` (`verify_email` | `password_reset`), `user_id`,
  `expires_at`, `used_at`.
- Consuming a token is atomic: `UPDATE … SET used_at = now WHERE id = ? AND
  used_at IS NULL AND expires_at > now RETURNING user_id`. Zero rows means
  invalid. This prevents double use if two requests race.

## Mailer

- `Mailer` service: `send({ to, subject, text }) → Effect<void, MailerError>`.
- `Mailer.layerDev`: writes to the `outbox` table and logs `to`, `subject`, and the
  link to the console. That's how tokens are retrieved in dev and tests.
- Templates (verify and reset) are plain-text builders in `platform/mail/`.
- Mail is sent **after** the DB write commits. If sending fails, the API request
  still succeeds and the user can use resend (verify) or request again (reset).
  The failure is logged.

## Rate limiting

- `RateLimiter` service: `consume(key, { limit, window }) →
  Effect<void, RateLimited>`. It uses **fixed windows** stored in SQL, so limits
  survive restarts: one atomic `INSERT … ON CONFLICT (key, window_start) DO
  UPDATE SET count = count + 1 RETURNING count`.
- Limits (builder may tune):

  | Endpoint | Keys | Limit |
  |---|---|---|
  | login (failures only) | `login:email:<email>` | 5 / 15 min |
  | login (all attempts) | `login:ip:<ip>` | 20 / 15 min |
  | signup | `signup:ip:<ip>` | 5 / hour |
  | verify-email/resend | `verify:user:<id>` | 3 / hour |
  | password-reset/request | `reset:email:<email>` and `reset:ip:<ip>` | 3 / hour and 10 / hour |

- The per-email login counter increments only on a failed password check, and a
  successful login deletes it. The per-IP counter counts every attempt.
- When over the limit, return `429 RateLimited` with a `Retry-After` header.
  For login, the check happens **before** the password verify, so a blocked
  attacker doesn't cost an argon2 hash.
- For reset requests, hitting the per-email limit still returns `202` but
  silently doesn't send. Returning 429 there would reveal that the email exists.
- **Client IP:** taken from the connection's remote address. `X-Forwarded-For`
  is honored only when `TRUST_PROXY=true`, using its left-most address.
- Old windows: expired rows are deleted lazily (when a key is touched) or by a
  periodic sweep. Builder's choice.

## Tokens

**Access token (JWT)**
- Signed with `jose`, HS256, secret from `JWT_SECRET` (required, at least 32
  bytes; the server refuses to start without it). Claims: `sub` = user id,
  `iss` = `"nauilabs"`, `aud` = `"nauilabs-web"`, `iat`, `exp` = iat + **15 min**.
- Time comes from Effect `Clock` (signing uses explicit `iat`/`exp`; verifying
  passes `currentDate`), so expiry is testable with `TestClock`.
- Cookie `access_token`: `httpOnly`, `sameSite: "lax"`, **`path: "/api"`** (every
  app must receive it), `secure` from config, `maxAge` 15 min.

**Refresh token (opaque, not a JWT)**
- 32 random bytes, base64url. Stored as **SHA-256(token)**. Lifetime 30 days
  from issue, renewed on each rotation.
- Each login/signup starts a new **family** (`family_id`). A refresh consumes the
  presented token and issues a successor in the same family.
- **Rotation is atomic:** `UPDATE refresh_tokens SET used_at = now WHERE id = ?
  AND used_at IS NULL AND revoked_at IS NULL AND expires_at > now RETURNING
  user_id, family_id`.
- **Reuse detection:** if the update returns no row but the token exists with
  `used_at` set, someone is replaying an old token. Then:
  - within a **10-second grace** of `used_at`: return 401 without revoking. This
    is a benign race from two tabs refreshing at once; the losing tab already
    shares the winner's new cookie;
  - after the grace: **revoke the entire family** (`revoked_at = now`) and
    return 401. *(Builder call.)*
- Cookie `refresh_token`: `httpOnly`, `sameSite: "strict"`,
  **`path: "/api/platform/v1/auth"`** (sent only to refresh/logout, never to app
  routes), `secure` from config, `maxAge` 30 days.
- Expired/used/revoked rows can be swept lazily. Builder's choice.

**Revocation semantics**
- Logout → revoke the family. Password reset → revoke **all** of the user's
  families. In both cases the access token lives on for at most 15 min. This lag
  is accepted (it's the JWT trade-off).

## Data model (SQLite via `@effect/sql-sqlite-bun@4.2.1`)

Database file path comes from config (`DATABASE_PATH`, default
`apps/backend/data/dev.sqlite`, gitignored).

```
users              id TEXT PK (uuid), email TEXT UNIQUE NOT NULL,
                   password_hash TEXT NOT NULL, email_verified_at TEXT NULL,
                   created_at TEXT NOT NULL
refresh_tokens     id TEXT PK (sha256 of token), user_id TEXT NOT NULL → users
                   ON DELETE CASCADE, family_id TEXT NOT NULL,
                   created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
                   used_at TEXT NULL, revoked_at TEXT NULL
auth_tokens        id TEXT PK (sha256 of token), user_id TEXT NOT NULL → users
                   ON DELETE CASCADE, purpose TEXT NOT NULL,
                   created_at TEXT NOT NULL, expires_at TEXT NOT NULL,
                   used_at TEXT NULL
rate_limits        key TEXT NOT NULL, window_start TEXT NOT NULL,
                   count INTEGER NOT NULL, PRIMARY KEY (key, window_start)
outbox             id TEXT PK, to_address TEXT, subject TEXT, body TEXT,
                   created_at TEXT NOT NULL
tangent_profiles   user_id TEXT PK → users, handle TEXT UNIQUE NOT NULL,
                   display_name TEXT NOT NULL, created_at TEXT NOT NULL
tangent_posts      id TEXT PK, author_id TEXT NOT NULL → users, content TEXT,
                   likes INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
```

Tables are created by migrations that run on startup (Effect SQL migrator).
Platform tables live in platform migrations, `tangent_*` in Tangent's.

Public `User` schema (API): `{ id, email, emailVerified, createdAt }`.
`password_hash` never leaves the `Users` service.

## Database portability (SQLite now, Postgres later)

The goal is that moving to Postgres means **one new layer, one config change,
and one set of migrations**, with no edits to services or handlers.

- **Services depend only on Effect's `SqlClient`**, never on `bun:sqlite` or a
  dialect-specific client. `db.ts` builds the client layer from config
  (`DATABASE_URL`: a `file:` path selects SQLite, `postgres://` selects Postgres
  later). Only SQLite is implemented now.
- **Portable SQL subset only:** `?`/template parameters via the `sql` tag;
  `INSERT … ON CONFLICT … DO UPDATE`; `RETURNING`; no `INSERT OR IGNORE`, no
  `AUTOINCREMENT`, no `rowid`, no SQLite date functions.
- **IDs and timestamps are generated in the app:** UUIDs via
  `crypto.randomUUID()`, and time via Effect `Clock`, which tests can control.
  Timestamps are stored as ISO-8601 UTC strings and compared as strings, which
  works the same in both databases. When moving to Postgres, the columns can
  become `timestamptz` in that dialect's migrations without query changes.
- **Booleans:** none are stored. Use nullable timestamps instead
  (`email_verified_at`, `used_at`), which avoids SQLite's 0/1 vs Postgres
  `boolean` mismatch.
- **Foreign keys:** SQLite needs `PRAGMA foreign_keys = ON` per connection.
  `db.ts` sets it so behavior matches Postgres.
- **Migrations** live in a per-dialect folder (`migrations/sqlite/…`), so a
  `migrations/postgres/…` set can be added side by side.
- **Transactions** via `sql.withTransaction`, which works the same on both.

## Module layout

```
apps/backend/src/
  db.ts                         SqlClient layer + migrator
  platform/
    api.ts                      PlatformApi (prefix /platform/v1)
    auth/
      api.ts                    AuthGroup endpoints, errors, schemas
      middleware.ts             BasicLogin, Authentication, CurrentUser
      handlers.ts
      jwt.ts                    AccessTokens service (sign / verify) over jose
      refresh-tokens.ts         RefreshTokens service (issue / rotate / revokeFamily / revokeAllForUser)
      tokens.ts                 AuthTokens service (issue / consume)
      password.ts               hash / verify wrapper over Bun.password
      rate-limit.ts             RateLimiter service + client IP helper
    mail/
      mailer.ts                 Mailer service, layerDev (outbox + console)
      templates.ts              verify / reset email text
    users/
      users.ts                  Users service (create / findByEmail / findById /
                                markVerified / setPassword)
  migrations/sqlite/            platform + tangent migrations
  modules/
    tangent/
      api.ts                    + profile endpoints; posts require Authentication
      profiles.ts               TangentProfiles service
      posts.ts                  SQL-backed layer replaces layerMemory
    app1/ ...                   prefix → /app1/v1, otherwise unchanged
    health/ ...
```

`CurrentUser` lives in `platform/auth/middleware.ts` and is the only identity
type apps import.

## Tangent changes

- `GET  /api/tangent/v1/me/profile` (Authentication): returns the caller's
  profile, or `404 ProfileNotFound` if they haven't joined Tangent.
- `POST /api/tangent/v1/me/profile` (Authentication + verified email),
  `{ handle, displayName }`:
  creates the profile. `handle` is lowercase `[a-z0-9_]`, 3–20 chars, unique
  (`409 HandleTaken`).
- `POST /posts` and `POST /posts/:id/like` require Authentication, a verified
  email (`403 EmailNotVerified`), **and** a Tangent profile
  (`403 ProfileRequired`). `NewPost` drops `authorId`
  and the author comes from `CurrentUser`.
- `GET /posts` and `GET /posts/:id` stay public.
- `Post` response gains `author: { handle, displayName }` alongside `authorId`.
- Likes keep today's behavior (a counter, no per-user dedup). Per-user likes are
  out of scope.
- `rankFeed` is unchanged; it's still the user's open TODO.

## Errors

All errors are `HttpApiError.Problem` (RFC 9457), following the existing
`PostNotFound` pattern, with `type` URLs under
`https://nauilabs.dev/problems/...`: `EmailTaken` 409, `InvalidCredentials` 401,
`Unauthorized` 401, `InvalidRefreshToken` 401, `ProfileNotFound` 404, `ProfileRequired` 403,
`HandleTaken` 409, `EmailNotVerified` 403, `InvalidToken` 400,
`RateLimited` 429 (+ `Retry-After`). Request validation failures stay the default 400.

## Testing

Tests run with **`bun test`** (not Vitest) via an Nx `test` target on
`@nauilabs/backend`, because `bun:sqlite` and `Bun.password` don't exist under
Vitest's Node runtime and faking them would weaken the tests. *(Builder call.)*

- Service-level tests against an in-memory SQLite (`:memory:`)
  layer: signup, duplicate email, login success and failure, access-token expiry (TestClock), refresh rotation,
  reuse detection (grace vs family revoke),
  logout revokes, the profile/handle rules, token expiry, single use, and the
  race-safe consume, reset revoking all refresh families, and rate-limit windows
  (with a test `Clock`).
- HTTP-level tests through the built `HttpApi` covering the cookie round trip:
  signup → read the token from the outbox → verify → create profile → post →
  logout → `me` returns 401. Also: an unverified user gets 403 on post; reset
  makes every other browser's refresh fail; the 6th bad login returns 429; a reset request for an
  unknown email returns 202.
- Run through Nx (`bun nx test @nauilabs/backend`).

## Left to the builder

- Exact Effect SQL migrator wiring and query style (`sql` template vs `SqlSchema`).
- Where `Bun.password` is wrapped (a service vs plain functions), as long as it's
  swappable in tests.
- How the `secure` cookie flag is configured (env var name). Other config:
  `DATABASE_URL`, `APP_BASE_URL`, `TRUST_PROXY`, `JWT_SECRET` (with an
  `apps/backend/.env.example`; Bun auto-loads `.env`, which stays gitignored).
- Seed data for local dev (optional). Existing in-memory seed posts are **not**
  migrated; the database starts empty. *(Builder call.)*
