# Platform Auth & Users Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Suite-wide email+password identity: signup, Basic-auth login issuing a JWT access token and a rotating refresh token (both httpOnly cookies, browser-only), email verification, password reset, rate limiting, and per-app Tangent profiles. Storage is Bun SQLite, kept portable to Postgres.

**Architecture:** A new `src/platform/` area owns identity: Users, RefreshTokens, AccessTokens (JWT), AuthTokens, Password, RateLimiter, Mailer, and the `Authentication` / `BasicLogin` security middlewares that provide `CurrentUser`. Apps such as Tangent only import `CurrentUser`, `Authentication` and `requireVerified`. All services depend on Effect's generic `SqlClient`. `db.ts` is the only file that knows about SQLite.

**Tech Stack:** Bun 1.4.5, Effect 4.2.1 (`effect/http-api`, `effect/http`), `@effect/sql-sqlite-bun@4.2.1`, `jose` (JWT), `Bun.password`, `bun test`, Nx 24.

**Spec:** `docs/superpowers/specs/2026-12-12-platform-auth-design.md`. Read it alongside this plan. Where they disagree, the spec wins.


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

## Global Constraints

- All paths below are relative to `apps/backend/`. Run commands from the repo root through Nx: `bun nx <target> @nauilabs/backend`.
- Pin `@effect/sql-sqlite-bun` to exactly `4.2.1`, matching `effect`/`@effect/platform-bun`. Add no other runtime dependencies.
- Services use only `SqlClient` from `effect/unstable/sql` (or the path the installed package exports) and never import `bun:sqlite` outside `src/db.ts`.
- Portable SQL only: the `sql` template tag, `ON CONFLICT … DO UPDATE`, `RETURNING`. No `INSERT OR IGNORE`, `AUTOINCREMENT`, `rowid`, or SQLite date functions. No boolean columns.
- IDs come from `crypto.randomUUID()`. Time comes from Effect `Clock` via `src/platform/time.ts`, never `Date.now()` in services. Timestamps are stored as ISO-8601 UTC strings.
- Secrets (passwords, tokens) are generated as 32 random bytes, encoded base64url, and stored only as SHA-256 hex. They never appear in logs or responses. Passwords travel as `Redacted`.
- Errors are `HttpApiError.Problem` with `type: "https://nauilabs.dev/problems/<kebab-name>"`, following `PostNotFound` in `src/modules/tangent/api.ts`.
- Infrastructure failures (`SqlError`) are `Effect.orDie`'d inside services, so service signatures carry only domain errors.
- Cookies (both `httpOnly`, `secure` from `COOKIE_SECURE`, default `false`):
  - `access_token`: a JWT, HS256, valid 15 min, `path: "/api"`, `sameSite: "lax"`.
  - `refresh_token`: opaque, valid 30 days, rotated on every use, `path: "/api/platform/v1/auth"`, `sameSite: "strict"`.
  - Tokens never appear in response bodies.
- JWT claims: `sub`, `iss: "nauilabs"`, `aud: "nauilabs-web"`, `iat`, `exp`. Verification accepts `HS256` only. `JWT_SECRET` is at least 32 bytes and is required at startup.
- No 401 response may carry a `WWW-Authenticate` header.
- Config env vars: `JWT_SECRET` (required), `DATABASE_URL` (default `file:data/dev.sqlite`), `COOKIE_SECURE`, `APP_BASE_URL` (default `http://localhost:4200`), `TRUST_PROXY` (default `false`), `PORT`.
- Tests live in a `__tests__/` folder inside the folder they cover (e.g. `auth/routes/__tests__/login.test.ts`, `auth/services/__tests__/jwt.test.ts`). They run with `bun test` and are excluded from `tsconfig.app.json`'s build. Where a task's **Test:** path says `<dir>/<name>.test.ts`, read it as `<dir>/__tests__/<name>.test.ts`.

## Review Focus

1. **Email normalization:** signing up as `" Foo@Example.COM "` then logging in as `foo@example.com` must work, and signing up again as `FOO@example.com` must 409. Tested in Task 4 and Task 7.
2. **Password containing `:`**, e.g. `"pa:ss:word1"`. Basic auth splits on the first colon only, so login must succeed. Tested in Task 7.
3. **The access cookie works across apps, and the refresh cookie does not leak:** the `access_token` from signup must authenticate `/api/tangent/v1/...` (`Path=/api`), and `refresh_token` is never sent to app routes. Tested in Task 6 and Task 12.
4. **A stale cookie on a public route:** `GET /api/tangent/v1/posts` with an expired or garbage `access_token` cookie returns 200. Tested in Task 12.
5. **Racing token use:** two concurrent `consume` calls on one token give exactly one success. Tested in Task 8.

## File Structure

```
apps/backend/
  package.json                       + @effect/sql-sqlite-bun, + nx "test" target
  tsconfig.app.json                  exclude src/**/*.test.ts, src/test/**
  .gitignore                         data/
  src/
    main.ts                          wire DbLive, platform layers, config
    api.ts                           root: .prefix("/api"), platform + apps, health below
    db.ts                            SqlLive (from DATABASE_URL), MigrationsLive, DbLive
    migrations/sqlite/index.ts       migration record (0001…0004)
    test/
      db.ts                          DbTest (:memory: + migrations)
      app.ts                         makeTestApp(): web handler + cookie-jar fetch helper
      outbox.ts                      latestMailTo(email), tokenFrom(body)
    platform/
      api.ts                         PlatformApi (prefix /platform/v1)
      config.ts                      AppConfig service (cookieSecure, appBaseUrl, trustProxy)
      time.ts                        nowIso, isoIn(ms)
      auth/
        api.ts                       schemas, errors, groups, accessCookie, refreshCookie
        crypto.ts                    generateToken, hashToken
        password.ts                  Password service
        jwt.ts                       AccessTokens service (jose)
        refresh-tokens.ts            RefreshTokens service (rotation, reuse detection)
        tokens.ts                    AuthTokens service
        rate-limit.ts                RateLimiter service, RULES, clientIp
        middleware.ts                CurrentUser, Authentication, BasicLogin, requireVerified
        cookie.ts                    issueTokens, clearAuthCookies
        handlers.ts                  platform handler layers
      mail/
        mailer.ts                    Mailer service, Mailer.layerDev
        templates.ts                 verifyEmailMessage, passwordResetMessage
      users/
        users.ts                     Users service, normalizeEmail, toPublicUser
    modules/
      app1/api.ts                    prefix → /app1/v1
      tangent/api.ts                 prefix → /tangent/v1, profile endpoints, auth on writes
      tangent/profiles.ts            TangentProfiles service, validateHandle
      tangent/posts.ts               Posts.layerSql replaces layerMemory
      tangent/handlers.ts
```

---

### Task 1: Database foundation and test harness

**Files:**
- Modify: `package.json` (dependency and `test` target), `tsconfig.app.json`, `.gitignore`
- Create: `src/db.ts`, `src/migrations/sqlite/index.ts`, `src/test/db.ts`, `src/platform/time.ts`
- Test: `src/db.test.ts`

**Interfaces:**
- Produces:
  - `SqlLive: Layer<SqlClient>`. It reads `DATABASE_URL`. A `file:<path>` value opens SQLite at `<path>`, creating parent directories. Any other scheme dies with `"Unsupported DATABASE_URL scheme: <scheme> (only file: is implemented)"`. After connecting it runs `PRAGMA foreign_keys = ON`.
  - `MigrationsLive: Layer<never, never, SqlClient>`, which runs `migrations` with the SQLite migrator `fromRecord` loader.
  - `DbLive = MigrationsLive.pipe(Layer.provideMerge(SqlLive))`.
  - `migrations: Record<string, Effect<void, unknown, SqlClient>>`. This task adds the key `"0001_users_refresh_tokens"`, which creates the `users` and `refresh_tokens` tables exactly as in the spec's Data model.
  - `DbTest: Layer<SqlClient>`. It opens `:memory:`, turns foreign keys on, and runs migrations. It's fresh per `Effect.provide`.
  - `nowIso: Effect<string>`, from `Clock.currentTimeMillis`. `isoIn(ms: number): Effect<string>` returns now + ms.

- [ ] **Step 1: Add the dependency and test target.** Run `bun add @effect/sql-sqlite-bun@4.2.1 --cwd apps/backend`. In `package.json` `nx.targets`, add `"test": { "executor": "nx:run-commands", "options": { "cwd": "apps/backend", "command": "bun test" } }`. Add `"exclude": ["src/**/*.test.ts", "src/test/**"]` to `tsconfig.app.json`. Add `data/` to `apps/backend/.gitignore`.

- [ ] **Step 2: Write the failing test** in `src/db.test.ts`.

```ts
test("migrations create users and refresh_tokens", () =>
  run(Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const rows = yield* sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`
    expect(rows.map((r) => r.name)).toEqual(expect.arrayContaining(["refresh_tokens", "users"]))
  })))

test("foreign keys are enforced", () =>
  run(Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const r = yield* Effect.exit(sql`INSERT INTO refresh_tokens (id, user_id, family_id, created_at, expires_at) VALUES ('x','nope','f','t','t')`)
    expect(Exit.isFailure(r)).toBe(true)
  })))
// run = (eff) => Effect.runPromise(Effect.provide(eff, DbTest))
```

- [ ] **Step 3: Run it to confirm it fails.** Run `bun nx test @nauilabs/backend`. Expected: FAIL (cannot resolve `./db.ts` / `DbTest`).
- [ ] **Step 4: Implement** `db.ts`, `migrations/sqlite/index.ts`, `test/db.ts` and `platform/time.ts` per the Interfaces above.
- [ ] **Step 5: Run it to confirm it passes.** Run `bun nx test @nauilabs/backend` and `bun nx typecheck @nauilabs/backend`. Expected: both pass.
- [ ] **Step 6: Commit.** `git add apps/backend && git commit -m "feat(backend): sqlite SqlClient layer, migrations, bun test target"`

---

### Task 2: Per-app versioned URL layout

**Files:**
- Modify: `src/api.ts`, `src/modules/app1/api.ts`, `src/modules/tangent/api.ts`
- Create: `src/test/app.ts`
- Test: `src/api.test.ts`

**Interfaces:**
- Produces:
  - Root `Api`: `HttpApi.make("portfolio").addHttpApi(App1Api).addHttpApi(TangentApi).prefix("/api").addHttpApi(HealthApi)`. Task 5 inserts `PlatformApi` first.
  - Module prefixes: `App1Api` uses `.prefix("/app1/v1")` and `TangentApi` uses `.prefix("/tangent/v1")`.
  - `makeTestApp(layer = AppTestLayer) → Promise<{ fetch(path: string, init?: RequestInit): Promise<Response>; dispose(): Promise<void> }>`. It's built on `HttpRouter.toWebHandler`. The returned `fetch` keeps a **cookie jar**: it stores `Set-Cookie` values and sends them back on later calls. `src/test/app.ts` also exports `AppTestLayer`, which mirrors `main.ts`'s `ApiLive` but uses test layers (`DbTest`, `Mailer.layerDev`, `Password.layerTest`). Later tasks extend it.

- [ ] **Step 1: Write the failing test.**

```ts
test("apps are mounted per-app versioned", async () => {
  const app = await makeTestApp()
  expect((await app.fetch("/api/app1/v1/items")).status).toBe(200)
  expect((await app.fetch("/api/tangent/v1/posts")).status).toBe(200)
  expect((await app.fetch("/health")).status).toBe(200)
  expect((await app.fetch("/api/v1/app1/items")).status).toBe(404)
  await app.dispose()
})
```

- [ ] **Step 2: Run it to confirm it fails.** Run `bun nx test @nauilabs/backend`. Expected: FAIL (status 404 for `/api/app1/v1/items`).
- [ ] **Step 3: Implement** the prefix changes and `src/test/app.ts`. Update the comment block in `api.ts` to describe the new layout.
- [ ] **Step 4: Run it to confirm it passes.** Run test and typecheck. Expected: both pass.
- [ ] **Step 5: Commit.** `git commit -m "refactor(backend): per-app versioned prefixes /api/<app>/v1"`

---

### Task 3: Crypto helpers, Password service, AccessTokens (JWT)

**Files:**
- Modify: `package.json` (add `jose`), `.env.example` (create: `JWT_SECRET=`, `DATABASE_URL=file:data/dev.sqlite`, `COOKIE_SECURE=false`, `APP_BASE_URL=http://localhost:4200`, `TRUST_PROXY=false`)
- Create: `src/platform/auth/crypto.ts`, `src/platform/auth/password.ts`, `src/platform/auth/jwt.ts`
- Test: `src/platform/auth/password.test.ts`, `src/platform/auth/jwt.test.ts`

**Interfaces:**
- Produces:
  - `generateToken(): string`: 32 bytes from `crypto.getRandomValues`, base64url, no padding.
  - `hashToken(token: string): string`: SHA-256 hex.
  - `class Password extends Context.Service<Password, { hash(plain: Redacted<string>): Effect<string>; verify(plain: Redacted<string>, hash: string): Effect<boolean>; verifyDummy(plain: Redacted<string>): Effect<false> }>()("platform/Password")`.
    - `Password.layer` uses the `Bun.password` default (argon2id).
    - `Password.layerTest` uses `{ algorithm: "bcrypt", cost: 4 }`.
    - `verifyDummy` verifies against a hash computed once when the layer is built, then returns `false`.
  - `ACCESS_TTL_SECONDS = 900`.
  - `class AccessTokens extends Context.Service<AccessTokens, { sign(userId: string): Effect<string>; verify(token: string): Effect<{ userId: string }, InvalidAccessToken> }>()("platform/AccessTokens")`.
    - `InvalidAccessToken` is an internal `Data.TaggedError`, not an HTTP error.
    - `AccessTokens.layer: Layer<AccessTokens, ConfigError>` reads `JWT_SECRET` as `Config.redacted`. It fails at startup if the secret is shorter than 32 bytes.
    - `AccessTokens.layerTest(secret = "x".repeat(32))`.
    - Signing uses `jose` `SignJWT`: `alg: "HS256"`, `sub`, `iss: "nauilabs"`, `aud: "nauilabs-web"`, and `iat`/`exp` set to explicit numbers from `Clock`.
    - Verifying uses `jwtVerify` with `{ algorithms: ["HS256"], issuer, audience, currentDate: new Date(clockMillis) }`.

- [ ] **Step 1: Add the dependency.** Use `bun add jose --cwd apps/backend` (latest; record the version). Create `.env.example`.
- [ ] **Step 2: Write the failing tests.**
  - `generateToken()` matches `/^[A-Za-z0-9_-]{43}$/`, and two calls differ.
  - `hashToken("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"`.
  - Password: hash then verify gives `true`, a different password gives `false`, and `verifyDummy` gives `false`.
  - JWT: `verify(sign("u1"))` gives `{ userId: "u1" }`.
  - After `TestClock.adjust("15 minutes")`, `verify` fails `InvalidAccessToken`.
  - A token signed with a different secret fails.
  - A token with `alg: "none"`, or a tampered payload segment, fails.
  - A token whose `aud` is `"other"` fails.
- [ ] **Step 3: Run them to confirm they fail.** Run `bun nx test @nauilabs/backend`. Expected: FAIL (modules missing).
- [ ] **Step 4: Implement** the three files.
- [ ] **Step 5: Run them to confirm they pass.**
- [ ] **Step 6: Commit.** `git commit -m "feat(platform): token crypto, Password service, JWT AccessTokens"`

---

### Task 4: Users and RefreshTokens services

**Files:**
- Create: `src/platform/users/users.ts`, `src/platform/auth/refresh-tokens.ts`, `src/platform/auth/api.ts` (schemas and errors only for now)
- Test: `src/platform/users/users.test.ts`, `src/platform/auth/refresh-tokens.test.ts`

**Interfaces:**
- Produces, in `auth/api.ts`:
  - `User = Schema.Struct({ id: String, email: String, emailVerified: Boolean, createdAt: String })`.
  - Errors: `EmailTaken` (409), `InvalidCredentials` (401), `Unauthorized` (401), `InvalidRefreshToken` (401), `EmailNotVerified` (403), `InvalidToken` (400) and `RateLimited` (429, `{ retryAfterSeconds: Number }`).
- Produces, in `users.ts`:
  - `type UserRow = { id: string; email: string; passwordHash: string; emailVerifiedAt: string | null; createdAt: string }`.
  - `normalizeEmail(raw: string): string`, which trims and lowercases.
  - `toPublicUser(row: UserRow): User`.
  - `class Users extends Context.Service<Users, { create(i: { email: string; passwordHash: string }): Effect<UserRow, EmailTaken>; findByEmail(email: string): Effect<Option<UserRow>>; findById(id: string): Effect<Option<UserRow>>; markVerified(id: string): Effect<void>; setPassword(id: string, passwordHash: string): Effect<void> }>()("platform/Users")`, with `Users.layer: Layer<Users, never, SqlClient>`.
  - `create` and `findByEmail` normalize their input. `markVerified` only sets `email_verified_at` when it's null.
- Produces, in `refresh-tokens.ts`:
  - `REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000` and `REUSE_GRACE_MS = 10_000`.
  - `type RotateResult = { _tag: "Rotated"; userId: string; token: string } | { _tag: "Invalid" } | { _tag: "ReuseWithinGrace" } | { _tag: "ReuseDetected" }`.
  - `class RefreshTokens extends Context.Service<RefreshTokens, { issue(userId: string, familyId?: string): Effect<string>; rotate(token: string): Effect<RotateResult>; revokeFamilyOf(token: string): Effect<void>; revokeAllForUser(userId: string): Effect<void> }>()("platform/RefreshTokens")`, with a `layer` that needs `SqlClient`.
  - `issue` without `familyId` starts a new family (`crypto.randomUUID()`).
  - `rotate` runs the spec's atomic `UPDATE … RETURNING`, then issues the successor in the same family, inside `sql.withTransaction`. When no row comes back, it reads the row by id:
    - `used_at` within the grace → `ReuseWithinGrace`;
    - `used_at` older than the grace → revoke the family, then `ReuseDetected`;
    - anything else → `Invalid`.

- [ ] **Step 1: Write the failing tests** (`DbTest`, `TestClock`).
  - Users:
    - `create({email:" Foo@Example.COM ", …})` stores `"foo@example.com"`, and creating `"FOO@example.com"` → `EmailTaken`.
    - `findByEmail("foo@EXAMPLE.com")` is `Some`.
    - `markVerified` is idempotent and keeps the first timestamp.
    - `toPublicUser` has no `passwordHash`.
  - RefreshTokens:
    - `rotate(issue(u))` → `Rotated` with a new token ≠ the old one, and `rotate(newToken)` → `Rotated`.
    - `rotate("garbage")` → `Invalid`.
    - Rotating the old token again immediately → `ReuseWithinGrace`, and the successor still rotates.
    - After `TestClock.adjust("11 seconds")`, rotating the old token → `ReuseDetected`, and then the successor → `Invalid` because the family is revoked.
    - After `TestClock.adjust("30 days")` → `Invalid`.
    - `revokeFamilyOf(t)` makes `t`'s family `Invalid`, but another family of the same user still rotates.
    - `revokeAllForUser` → both families are `Invalid`.
    - The DB id ≠ the raw token.
- [ ] **Step 2: Run them to confirm they fail.**
- [ ] **Step 3: Implement.** Map the unique violation on `users.email` to `EmailTaken`, and every other `SqlError` with `orDie`. (Task 1 already created `refresh_tokens`.)
- [ ] **Step 4: Run them to confirm they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): Users and rotating RefreshTokens services"`

---

### Task 5: Platform API: signup, me, Authentication middleware (JWT cookie)

**Files:**
- Create: `src/platform/api.ts`, `src/platform/config.ts`, `src/platform/auth/middleware.ts`, `src/platform/auth/cookie.ts`, `src/platform/auth/handlers.ts`
- Modify: `src/platform/auth/api.ts`, `src/api.ts`, `src/main.ts`, `src/test/app.ts`
- Test: `src/platform/auth/signup-me.test.ts`

**Interfaces:**
- Consumes: `Users`, `RefreshTokens`, `AccessTokens`, `Password`, `User`, and the errors from Task 4.
- Produces:
  - `accessCookie = HttpApiSecurity.apiKey({ in: "cookie", key: "access_token" })` and `refreshCookie = HttpApiSecurity.apiKey({ in: "cookie", key: "refresh_token" })`.
  - `Email`: a string **decoded through a trim transform** (surrounding spaces are accepted, not rejected), non-empty, matching `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`, max 254.
  - `PasswordInput`: a string of 8–128 chars.
  - `SignupPayload = { email: Email, password: PasswordInput }`.
  - Groups:
    - `platformAuth`, public: `signup` (POST `/auth/signup`, 201 `User`, error `EmailTaken`).
    - `platformSession`, `.middleware(Authentication)`: `me` (GET `/auth/me`, `User`).
  - `PlatformApi = HttpApi.make("platform").add(...groups).prefix("/platform/v1")`. Root `Api` adds `PlatformApi` before the apps.
  - `class AppConfig extends Context.Service<AppConfig, { cookieSecure: boolean; appBaseUrl: string; trustProxy: boolean }>()("platform/AppConfig")`. `AppConfig.layer` reads env and `AppConfig.layerTest(overrides?)` serves tests.
  - `class CurrentUser extends Context.Service<CurrentUser, { userId: string }>()("platform/CurrentUser")`.
  - `class Authentication extends HttpApiMiddleware.Service<Authentication, { provides: CurrentUser }>()("platform/Authentication", { error: Unauthorized, security: { access: accessCookie } })`, with `AuthenticationLive: Layer<Authentication, never, AccessTokens>`.
    - It verifies the JWT (**no DB access**) and runs `Effect.provideService(httpEffect, CurrentUser, { userId })`.
    - Any failure → `Unauthorized`.
  - `issueTokens(userId: string, familyId?: string): Effect<void, never, AccessTokens | RefreshTokens | AppConfig | HttpServerRequest>` signs an access token, issues a refresh token, and sets both cookies.
  - `clearAuthCookies: Effect<void, never, AppConfig | HttpServerRequest>`.
  - Cookie options:
    - access: `path: "/api"`, `sameSite: "lax"`, `maxAge: 900`;
    - refresh: `path: "/api/platform/v1/auth"`, `sameSite: "strict"`, `maxAge` 30 days;
    - both: `httpOnly: true`, `secure: cookieSecure`. Clearing sets an empty value and `expires: new Date(0)` on the same paths.
  - Signup: create the user → `issueTokens` → return `toPublicUser`. Task 8 adds the verification email.
  - `me`: loads `Users.findById(CurrentUser.userId)`. A missing user (deleted) → `Unauthorized`.
  - `main.ts` provides `DbLive`, `Users.layer`, `RefreshTokens.layer`, `AccessTokens.layer`, `Password.layer`, `AppConfig.layer` and `AuthenticationLive`.

- [ ] **Step 1: Write the failing tests** (`makeTestApp`).
  - signup `{email:"a@b.co", password:"hunter2!!"}` → 201. The body has `emailVerified:false` and no `password`, `passwordHash` or token keys.
  - The two `Set-Cookie` headers:
    - `access_token=…; Path=/api; HttpOnly; SameSite=Lax; Max-Age=900`;
    - `refresh_token=…; Path=/api/platform/v1/auth; HttpOnly; SameSite=Strict`.
  - The access cookie value has 3 dot-separated segments, and the refresh value matches `/^[A-Za-z0-9_-]{43}$/`.
  - `GET /api/platform/v1/users/me` → 200 with the same email.
  - The same email again → 409 `email-taken`.
  - A password of 7 chars → 400, 129 → 400, exactly 128 → 201.
  - `me` with no cookie → 401 and no `www-authenticate` header. `me` with `Cookie: access_token=garbage` → 401.
- [ ] **Step 2: Run them to confirm they fail.**
- [ ] **Step 3: Implement**, and wire `main.ts`.
- [ ] **Step 4: Run them to confirm they pass.** Then `bun nx serve @nauilabs/backend` (with `JWT_SECRET` in `apps/backend/.env`). `/api/docs` should show the `access` cookie scheme on `me`.
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): signup, JWT access-cookie Authentication, me"`

---

### Task 6: Refresh and logout

**Files:**
- Modify: `src/platform/auth/api.ts`, `src/platform/auth/handlers.ts`
- Test: `src/platform/auth/refresh-logout.test.ts`

**Interfaces:**
- Consumes: `RefreshTokens.rotate`/`revokeFamilyOf`, `issueTokens`, `clearAuthCookies`, `refreshCookie`.
- Produces, in `platformAuth`, both public:
  - `refresh`: POST `/auth/refresh` → 204, error `InvalidRefreshToken`.
    - It reads the cookie via `HttpApiBuilder.securityDecode(refreshCookie)`.
    - `Rotated` → sign an access token, set both cookies (the successor refresh token), 204.
    - Any other result → `clearAuthCookies`, then fail `InvalidRefreshToken`.
  - `logout`: POST `/auth/logout` → 204 always. If a refresh cookie is present, `revokeFamilyOf`. Always `clearAuthCookies`.

- [ ] **Step 1: Write the failing tests** (`makeTestApp`; the jar only sends the refresh cookie to matching paths, so implement path matching in `src/test/app.ts` if not done already).
  - signup → refresh → 204, with new values for both cookies, and `me` → 200.
  - Refreshing with **no** cookie → 401 `invalid-refresh-token`.
  - Replaying the *old* refresh value from a second jar more than 10 s later (`TestClock.adjust("11 seconds")`) → 401. The first jar's refresh → 401 too, because the family was revoked.
  - The access token expires: `TestClock.adjust("16 minutes")` → `me` 401 → refresh → 204 → `me` 200.
  - logout → 204, both cookies cleared, and a following refresh → 401.
  - logout with no cookies → 204.
  - `GET /api/platform/v1/users/me` requests carry **no** `refresh_token` cookie (path scoping), so the jar must not send it.
- [ ] **Step 2: Run them to confirm they fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them to confirm they pass.**
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): refresh-token rotation endpoint and logout"`

---

### Task 7: Login via the BasicLogin strategy

**Files:**
- Modify: `src/platform/auth/middleware.ts`, `src/platform/auth/api.ts`, `src/platform/auth/handlers.ts`, `src/main.ts`
- Test: `src/platform/auth/login.test.ts`

**Interfaces:**
- Produces:
  - `class BasicLogin extends HttpApiMiddleware.Service<BasicLogin, { provides: CurrentUser }>()("platform/BasicLogin", { error: [InvalidCredentials, RateLimited], security: { basic: HttpApiSecurity.basic } })` and `BasicLoginLive: Layer<BasicLogin, never, Users | Password>`. Task 10 adds `RateLimiter` to its requirements.
  - In group `platformAuth`, endpoint-level `.middleware(BasicLogin)`: `login` (POST `/auth/login`, `User`). The handler reads `CurrentUser`, calls `issueTokens(userId)` (a new family), loads the user, and returns `toPublicUser`.

- [ ] **Step 1: Write the failing tests.**
  - Signup `Foo@Example.com` / `pa:ss:word1`, then logout. Login with header `Authorization: Basic base64("foo@example.com:pa:ss:word1")` → 200, and both cookies are set. `me` → 200.
  - Wrong password → 401 with `type` ending in `invalid-credentials`. An unknown email → a 401 with an identical body. Neither has `www-authenticate`.
  - No `Authorization` header → 401.
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: 🧑‍💻 USER CONTRIBUTION: write the verify callback** (the Passport `verify(username, password, done)` equivalent). This is the `basic` handler in `BasicLoginLive`: `(httpEffect, { credential: { username, password } }) => …`. It must:
  - normalize the email;
  - on an unknown user, call `password.verifyDummy` and then fail `InvalidCredentials`, so timing stays equal;
  - on a known user, `verify` and fail `InvalidCredentials` when false;
  - on success, `Effect.provideService(httpEffect, CurrentUser, { userId: row.id })`.

  The implementer sets up the layer, then leaves a `TODO(you)` body with this checklist for the user.
- [ ] **Step 4: Run it to confirm it passes.**
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): Basic-auth login strategy issuing JWT + refresh cookies"`

---

### Task 8: Auth tokens, Mailer, email verification

**Files:**
- Create: `src/platform/auth/tokens.ts`, `src/platform/mail/mailer.ts`, `src/platform/mail/templates.ts`, `src/test/outbox.ts`
- Modify: `src/migrations/sqlite/index.ts` (add `"0002_auth_tokens_outbox"` for the `auth_tokens` and `outbox` tables per the spec; `users.email_verified_at` already exists from 0001), `src/platform/auth/api.ts`, `src/platform/auth/handlers.ts`, `src/main.ts`, `src/test/app.ts`
- Test: `src/platform/auth/tokens.test.ts`, `src/platform/auth/verify-email.test.ts`

**Interfaces:**
- Produces:
  - `type TokenPurpose = "verify_email" | "password_reset"`. `VERIFY_TTL_MS = 24h`, `RESET_TTL_MS = 1h`.
  - `class AuthTokens extends Context.Service<AuthTokens, { issue(userId: string, purpose: TokenPurpose): Effect<string>; consume(token: string, purpose: TokenPurpose): Effect<Option<string>> }>()("platform/AuthTokens")`, with a `layer` that needs `SqlClient`.
    - `issue` first marks the user's unused tokens of that purpose as used, then inserts a new one with the purpose's TTL.
    - `consume` is a **single** `UPDATE auth_tokens SET used_at = ? WHERE id = ? AND purpose = ? AND used_at IS NULL AND expires_at > ? RETURNING user_id`.
  - `class Mailer extends Context.Service<Mailer, { send(m: { to: string; subject: string; text: string }): Effect<void, MailerError> }>()("platform/Mailer")`. `Mailer.layerDev` inserts into `outbox` and logs `to`/`subject`/`text` with `Effect.logInfo`. `MailerError` is a `Data.TaggedError`.
  - `sendSafely(m): Effect<void, never, Mailer>` logs a warning on `MailerError`.
  - Templates:
    - `verifyEmailMessage(baseUrl, token)` → `{ subject: "Verify your email", text }`, where `text` contains `${baseUrl}/verify-email?token=${token}`.
    - `passwordResetMessage(baseUrl, token)` → `{ subject: "Reset your password", text }`, where `text` contains `${baseUrl}/reset-password?token=${token}`.
  - Test helpers: `latestMailTo(email): Effect<Option<{ subject: string; body: string }>, never, SqlClient>` and `tokenFrom(body: string): string`, which extracts the `token=` value.
  - Endpoints:
    - `verifyEmail` is POST `/auth/verify-email` `{ token: String }` → 204, error `InvalidToken`, in `platformAuth`.
    - `resendVerification` is POST `/auth/verify-email/resend` → 204, in `platformSession`. It sends nothing if the account is already verified.
  - Signup now issues a `verify_email` token after the user insert and calls `sendSafely`.

- [ ] **Step 1: Write the failing tests.**
  - tokens: `issue` → `consume` gives `Some(userId)`, and a second `consume` gives `None`.
  - Consuming with the wrong purpose gives `None`. After `TestClock.adjust("25 hours")` it gives `None`.
  - Issuing twice invalidates the first token.
  - **Concurrency:** `Effect.all([consume(t), consume(t)], { concurrency: 2 })` gives exactly one `Some`.
  - flow: signup → the outbox has "Verify your email" to that address → POST verify-email with `tokenFrom(body)` → 204 → `me.emailVerified === true`.
  - Reusing the token → 400 `invalid-token`.
  - resend sends a new mail, and the old token → 400.
  - resend when already verified → 204 and no new outbox row.
  - Signup still returns 201 when `Mailer` fails (test layer whose `send` always fails).
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it to confirm it passes.**
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): auth tokens, dev mailer, email verification"`

---

### Task 9: Password reset

**Files:**
- Modify: `src/platform/auth/api.ts`, `src/platform/auth/handlers.ts`
- Test: `src/platform/auth/password-reset.test.ts`

**Interfaces:**
- Consumes: `AuthTokens`, `Mailer`/`sendSafely`, `passwordResetMessage`, `Users.setPassword`, `Users.markVerified`, `RefreshTokens.revokeAllForUser`, `Password.hash`.
- Produces, in `platformAuth`:
  - `passwordResetRequest`: POST `/auth/password-reset/request` `{ email: Email }` → **202** always.
  - `passwordResetConfirm`: POST `/auth/password-reset/confirm` `{ token: String, newPassword: PasswordInput }` → 204, error `InvalidToken`. The token consume, `setPassword`, `markVerified` and `revokeAllForUser` run inside one `sql.withTransaction`.

- [ ] **Step 1: Write the failing tests.**
  - A request for an unknown email → 202 and no outbox row.
  - A request for a known email → 202 and an outbox row "Reset your password".
  - Two browsers exist (sign up, then log in from a second cookie jar). confirm → 204, then **refresh** on both jars → 401. (The access tokens still work until they expire, which is the accepted JWT lag.)
  - Login with the old password → 401. Login with the new one → 200.
  - An unverified user who completes a reset → `me.emailVerified === true`.
  - Reusing the token → 400. Using a `verify_email` token here → 400.
  - After `TestClock.adjust("61 minutes")` → 400.
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it to confirm it passes.**
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): password reset revoking all refresh families"`

---

### Task 10: Rate limiting

**Files:**
- Create: `src/platform/auth/rate-limit.ts`
- Modify: `src/migrations/sqlite/index.ts` (add `"0003_rate_limits"`), `src/platform/auth/middleware.ts`, `src/platform/auth/handlers.ts`, `src/main.ts`, `src/test/app.ts`
- Test: `src/platform/auth/rate-limit.test.ts`

**Interfaces:**
- Produces:
  - `type Rule = { limit: number; windowMs: number }`.
  - `RULES`:
    - `loginEmail` 5/15min and `loginIp` 20/15min;
    - `signupIp` 5/1h;
    - `resendUser` 3/1h;
    - `resetEmail` 3/1h and `resetIp` 10/1h.
  - `class RateLimiter extends Context.Service<RateLimiter, { check(key: string, rule: Rule): Effect<void, RateLimited>; hit(key: string, rule: Rule): Effect<number>; consume(key: string, rule: Rule): Effect<void, RateLimited>; reset(key: string): Effect<void> }>()("platform/RateLimiter")`.
    - `windowStart = floor(now / windowMs) * windowMs`, as an ISO string.
    - `hit` is one `INSERT … ON CONFLICT (key, window_start) DO UPDATE SET count = count + 1 RETURNING count`, and it deletes the key's rows from older windows.
    - `check` fails when the current count ≥ limit. `consume` = `hit`, then fail if the count > limit.
    - On failure, before failing, it calls `HttpEffect.appendPreResponseHandler` to set `retry-after: <retryAfterSeconds>`, where `retryAfterSeconds = ceil((windowStart + windowMs - now) / 1000)`. That step requires `HttpServerRequest` only when present, so implement it as a separate `withRetryAfter` used in handlers and middleware rather than inside the service.
  - `clientIp: Effect<string, never, HttpServerRequest | AppConfig>`. With `trustProxy`, it uses the left-most `x-forwarded-for` entry if present. Otherwise it uses `request.remoteAddress`, falling back to `"unknown"`.
  - Wiring:
    - **login (`BasicLoginLive`):** `consume(login:ip:<ip>)`, then `check(login:email:<email>)` **before** the password verify. On a failed verify, `hit(login:email:<email>)`. On success, `reset(login:email:<email>)`.
    - **signup:** `consume(signup:ip:<ip>)`.
    - **resend:** `consume(verify:user:<id>)`.
    - **reset request:** `consume(reset:ip:<ip>)` returns 429 when over. Then the email key: if `consume(reset:email:<email>)` fails, return 202 **without sending**, and never 429.

- [ ] **Step 1: Write the failing tests.**
  - Service: 3× `consume` with limit 3 succeeds, and the 4th fails `RateLimited`. After `TestClock.adjust(windowMs)` it succeeds again.
  - HTTP: 5 bad logins for one email → each 401. The 6th, even with the **correct** password → 429 with a `retry-after` header that's a positive integer ≤ 900.
  - Correct login after 4 failures → 200, and the counter resets, so 5 more failures are allowed.
  - The 6th signup from one IP within the hour → 429.
  - 4 reset requests for one email → all 202, and only 3 outbox rows.
  - `clientIp` ignores `x-forwarded-for` unless `trustProxy`.
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it to confirm it passes.** Also re-run the whole suite, because earlier login tests must stay under the limits.
- [ ] **Step 5: Commit.** `git commit -m "feat(platform): SQL fixed-window rate limiting on auth endpoints"`

---

### Task 11: requireVerified and Tangent profiles

**Files:**
- Create: `src/modules/tangent/profiles.ts`
- Modify: `src/platform/auth/middleware.ts`, `src/migrations/sqlite/index.ts` (add `"0004_tangent"` with `tangent_profiles` and `tangent_posts` per the spec), `src/modules/tangent/api.ts`, `src/modules/tangent/handlers.ts`, `src/main.ts`
- Test: `src/modules/tangent/profiles.test.ts`

**Interfaces:**
- Produces:
  - `requireVerified: Effect<User, EmailNotVerified, CurrentUser | Users>`, in `middleware.ts`. It loads the user from the DB, so verification takes effect immediately and no token refresh is needed.
  - `Profile = Schema.Struct({ userId: String, handle: String, displayName: String, createdAt: String })`.
  - `NewProfile = { handle: String, displayName: String (trimmed, 1–50) }`.
  - Errors: `ProfileNotFound` (404), `ProfileRequired` (403) and `HandleTaken` (409).
  - `validateHandle(raw: string): Either<string, string>`. Right is the normalized handle; Left is the reason.
  - `class TangentProfiles extends Context.Service<TangentProfiles, { create(userId: string, input: NewProfile): Effect<Profile, HandleTaken>; findByUserId(userId: string): Effect<Option<Profile>> }>()("tangent/TangentProfiles")`, with `layer` needing `SqlClient`.
  - Group `tangentMe`, `.middleware(Authentication)`:
    - GET `/me/profile` → `Profile`, error `ProfileNotFound`.
    - POST `/me/profile` `NewProfile` → 201 `Profile`, errors `EmailNotVerified`, `HandleTaken`, and 400 for an invalid handle (`InvalidHandle` problem with a `reason` field).
  - Creating a profile when one exists → 409 `HandleTaken`, keeping one profile per user.

- [ ] **Step 1: Write the failing tests.**
  - An unverified user POSTing a profile → 403 `email-not-verified`.
  - Verified (via the outbox token) → 201, then GET → 200.
  - Another user taking the same handle in a different case (`"Anthony"` vs `"anthony"`) → 409.
  - `"ab"` → 400, `"a".repeat(21)` → 400, `"bad-handle"` → 400, `"good_handle_1"` → 201.
  - GET before creating → 404.
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: 🧑‍💻 USER CONTRIBUTION: `validateHandle`.** The spec fixes lowercase `[a-z0-9_]` and 3–20 chars. The user decides the rest:
  - normalize case or reject uppercase;
  - whether to trim;
  - a reserved list such as `admin` or `me`;
  - leading/trailing or double `_`.

  The implementer leaves a `TODO(you)` body that passes the spec cases above.
- [ ] **Step 4: Run it to confirm it passes.**
- [ ] **Step 5: Commit.** `git commit -m "feat(tangent): per-app profiles gated on verified email"`

---

### Task 12: Tangent posts on SQL with authenticated writes

**Files:**
- Modify: `src/modules/tangent/posts.ts`, `src/modules/tangent/api.ts`, `src/modules/tangent/handlers.ts`, `src/main.ts`
- Test: `src/modules/tangent/posts.test.ts`

**Interfaces:**
- Consumes: `CurrentUser`, `Authentication`, `requireVerified`, `TangentProfiles`.
- Produces:
  - `Post` gains `author: { handle: String, displayName: String }`.
  - `NewPost = { content: PostContent }`, with **no `authorId`**. Remove the `TODO(auth)` comment.
  - `Posts` is the same interface except `create(authorId: string, input: NewPost)`. `Posts.layerSql` replaces `layerMemory`, which is deleted along with the seed data. `feed` and `findById` join `tangent_profiles` for `author`. `like` is `UPDATE … SET likes = likes + 1 … RETURNING`. `rankFeed` is untouched.
  - Groups: `tangentPosts` stays public (`feed`, `get`). The new group `tangentPostWrites`, with `.middleware(Authentication)`, holds `create` and `like`. Both run `requireVerified`, then load the profile, failing `ProfileRequired` when it's absent.

- [ ] **Step 1: Write the failing tests.**
  - Unauthenticated `POST /api/tangent/v1/posts` → 401.
  - Authenticated but unverified → 403 `email-not-verified`. Verified with no profile → 403 `profile-required`.
  - Full flow: signup (platform cookie) → verify → profile → post `{content:"hi"}` → 201 with `authorId === me.id` and `author.handle`.
  - A body containing `authorId: "someone-else"` is ignored or rejected, and the post's `authorId` is still the caller.
  - `GET /posts` with header `Cookie: access_token=garbage` → 200 and includes the post.
  - like → `likes === 1`. `like` on an unknown id → 404.
- [ ] **Step 2: Run it to confirm it fails.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it to confirm it passes.** Then run the full suite, `typecheck`, `lint` and `build` for `@nauilabs/backend`.
- [ ] **Step 5: Smoke test the running server.** Run `bun nx serve @nauilabs/backend`. With `curl -c jar -b jar`, go signup → copy the token from the console log → verify → profile → post → feed, all against `http://localhost:3000/api/...`. Check that `/api/docs` lists every new endpoint.
- [ ] **Step 6: Commit.** `git commit -m "feat(tangent): SQL-backed posts with authenticated authorship"`
