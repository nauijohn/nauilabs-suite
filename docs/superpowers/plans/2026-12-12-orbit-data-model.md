# Orbit Data Model Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give Orbit its own SQLite database with profiles, posts, likes and follows, move posts and likes onto it, and update the web app (sign-up with handle, planet set-up, author names, resonate toggle, delete, Field zoom).

**Architecture:** A second SQL connection is exposed as an `OrbitSql` service. Orbit service layers are built with the platform `SqlClient` tag locally re-provided from `OrbitSql`, so `SqlModel`/`SqlSchema` helpers work unchanged and the two databases can't be mixed up. Per-resource backend layout (`models/`, `contracts/`, `routes.ts`, `handlers/`, `services/`, `__tests__/`) under `apps/backend/src/modules/orbit/`. Shared schemas live in `packages/contracts/src/orbit/`. The web app keeps services → queryOptions/mutationOptions, contract-decoded responses, and Tailwind on shadcn components.

**Tech Stack:** Bun, Effect v4 (`effect/http-api`, `effect/sql`, `Model.Class`), `@effect/sql-sqlite-bun`, React 19, TanStack Router/Query, axios, `@nauilabs/ui` (shadcn), Vitest (web), `bun:test` (backend).

**Spec:** `docs/superpowers/specs/2026-12-12-orbit-data-model-design.md`

## Global Constraints

- Orbit DB from `ORBIT_DATABASE_URL`, default `file:data/orbit.sqlite`; only `file:` is implemented, same as `DATABASE_URL`.
- Portable SQL: app-generated UUIDs, ISO-8601 UTC TEXT timestamps, no booleans, no AUTOINCREMENT/rowid.
- No Orbit table in the platform DB; no cross-database foreign keys. `user_id`s in the Orbit DB are platform `users.id` as TEXT.
- DB/API/contract names are generic (`profiles`, `posts`, `likes`, `follows`); UI copy uses `apps/web/orbit/docs/terminology.md` (Planet, Launch, Resonate, Satellite).
- Handle: 3–20 chars `[a-z0-9_]`, stored lowercase (input may be any case; the server lowercases). Display name 1–50 chars trimmed. Bio ≤160 chars. Post content 1–280 trimmed (existing `PostContent`).
- Field window: `7d` (default) | `30d` | `365d` | `all`; no paging.
- Problem types (via `problemType(slug)`): `profile-not-found` 404, `profile-required` 403, `handle-taken` 409, `profile-exists` 409, `post-not-found` 404, `not-your-post` 403.
- `rankFeed` in `modules/orbit/posts/services/posts.ts` stays the user's `TODO(you)`; keep its signature `(posts: ReadonlyArray<Post>) => ReadonlyArray<Post>`.
- Web styling: shadcn from `@nauilabs/ui` first, Tailwind classes only, no new CSS files, no `style={{}}`.
- Never edit the main checkout. Work in `.worktrees/docs-orbit-data-model` (branch `docs/orbit-data-model`; rename to `feat/orbit-data-model` before pushing).

## Review Focus

1. **Handle case collisions:** "Imani" after "imani" exists → 409 `handle-taken`, not a 500. Test in Task 2.
2. **Sign-up half succeeds:** account created, profile create fails (handle taken) → user is signed in and lands on `/setup` with handle and name kept. Test in Task 6.
3. **Double resonate / un-resonate never-resonated:** both succeed, count stays right (1 then 0, never 2 or -1). Test in Task 3.
4. **Deleted launches:** gone from the Field, 404 on get/like/unlike, deleting someone else's is 403. Test in Task 3.
5. **Expired or garbage access cookie on public reads:** `GET /posts` answers 200 with `likedByMe: false`, never 401. Test in Task 3.

---

### Task 1: The Orbit database

**Files:**
- Create: `apps/backend/src/modules/orbit/db.ts`
- Create: `apps/backend/src/migrations/orbit/sqlite/index.ts`
- Create: `apps/backend/src/modules/orbit/__tests__/db.test.ts`
- Modify: `apps/backend/src/main.ts`, `apps/backend/src/app.ts` (`appServices` infra type gains `OrbitSql`), `apps/backend/src/test/app.ts` (`TestInfra` gains `OrbitDbTest`), `apps/backend/src/test/db.ts`, `apps/backend/.env.example`

**Interfaces:**
- Produces:
  - `class OrbitSql extends Context.Service<OrbitSql, SqlClient>()("orbit/OrbitSql")`
  - `OrbitDbLive: Layer.Layer<OrbitSql>`: reads `ORBIT_DATABASE_URL`, reuses `sqliteLayer` from `src/db.ts`, runs Orbit migrations.
  - `OrbitDbTest: Layer.Layer<OrbitSql>`: `:memory:` with migrations, in `test/db.ts`.
  - `withOrbitSql<A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E, Exclude<R, SqlClient> | OrbitSql>`: provides `SqlClient` from `OrbitSql` to that layer only.
  - `runOrbit` helper in `test/run.ts`: like `runWith` but providing `OrbitDbTest` plus `withOrbitSql(services)`.

- [ ] **Step 1: Write the failing tests** in `modules/orbit/__tests__/db.test.ts`, running raw SQL through `OrbitSql` on `OrbitDbTest`:
  - `creates profiles, posts, likes, follows`: `SELECT name FROM sqlite_master WHERE type='table'` contains all four.
  - `a post can't be both a reply and a drift`: inserting a post with both `parent_id` and `branched_from_id` set fails.
  - `parent and root are set together`: a post with `parent_id` set and `root_id` null fails.
  - `you can't follow yourself`: a `follows` row with `follower_id = followee_id` fails.
  - `one like per person per post`: a second identical `likes` row fails.
  - `posts need a profile`: a post whose `author_id` has no profile fails (foreign keys on).
  - `the platform database has no orbit tables`: `DbTest` has no `posts` table.

- [ ] **Step 2: Run, expect FAIL**: `bun nx test @nauilabs/backend -- modules/orbit/__tests__/db.test.ts` → cannot resolve `../db.ts`.

- [ ] **Step 3: Implement** the migration `0001_orbit_core` with the four tables, CHECKs and indexes exactly as in the spec's tables (including the partial index `posts_field_idx ON posts (created_at) WHERE parent_id IS NULL`, and `ON DELETE CASCADE` on `likes.post_id`, `likes.user_id`, `follows.*`). Then implement `OrbitSql`, `OrbitDbLive`, `withOrbitSql`, `OrbitDbTest`, `runOrbit`. Wire `OrbitDbLive` into `main.ts` infra and `OrbitDbTest` into `TestInfra`. Add `ORBIT_DATABASE_URL=file:data/orbit.sqlite` to `.env.example`.

- [ ] **Step 4: Run, expect PASS**: the same command; then `bun nx run-many -t typecheck test -p @nauilabs/backend` → only the known login `TODO(you)` failure.

- [ ] **Step 5: Commit** `feat(orbit): own database with profiles, posts, likes and follows tables`.

---

### Task 2: Profiles (Planets)

**Files:**
- Create: `packages/contracts/src/orbit/profiles/{requests,responses,errors}.ts`
- Create: `apps/backend/src/modules/orbit/profiles/models/profile.ts`
- Create: `apps/backend/src/modules/orbit/profiles/contracts/{requests,responses,errors}.ts` (re-exports, like posts)
- Create: `apps/backend/src/modules/orbit/profiles/services/profiles.ts`
- Create: `apps/backend/src/modules/orbit/profiles/routes.ts`, `handlers/{me,create,by-handle,index}.ts`
- Create: `apps/backend/src/modules/orbit/profiles/__tests__/profiles.test.ts`
- Modify: `apps/backend/src/modules/orbit/api.ts`, `apps/backend/src/app.ts`, `apps/backend/src/test/http.ts`

**Interfaces:**
- Consumes: `OrbitSql`, `withOrbitSql`, `runOrbit` (Task 1); `CurrentUser`, `Authentication`, `Unauthorized` (platform).
- Produces:
  - Contracts:
    - `Handle`: string matching `/^[A-Za-z0-9_]{3,20}$/`.
    - `DisplayName`: trimmed, 1–50 chars.
    - `Bio`: ≤160 chars.
    - `NewProfile = Struct({ handle: Handle, displayName: DisplayName, bio: optional(Bio) })`.
    - `Profile = Struct({ userId, handle, displayName, bio: NullOr(String), createdAt, satellites: Number, orbiting: Number })`.
    - Errors `ProfileNotFound` (404, `{}`), `ProfileRequired` (403, `{}`), `HandleTaken` (409, `{ handle }`), `ProfileExists` (409, `{}`).
  - `class Profiles extends Context.Service<Profiles, {...}>()("orbit/Profiles")`:
    - `create(userId: string, input: NewProfile): Effect<Profile, HandleTaken | ProfileExists>`
    - `findByUserId(userId: string): Effect<Option<Profile>>`
    - `findByHandle(handle: string): Effect<Option<Profile>>`
    - `require(userId: string): Effect<void, ProfileRequired>`: used by every Orbit write.
    - `static layer`, built with `withOrbitSql`.
  - Routes (`ProfilesGroup("orbitProfiles")`):
    - public `GET /profiles/handle/:handle` → `Profile` | `ProfileNotFound`.
    - `ProfileWritesGroup("orbitProfileWrites")` with `.middleware(Authentication)`:
      - `GET /profiles/me` → `Profile` | `ProfileNotFound`;
      - `POST /profiles/me` → 201 `Profile` | `HandleTaken` | `ProfileExists`.
  - `test/http.ts`: `ORBIT = "/api/orbit/v1"`, `createProfile(c, handle = "imani", displayName = "Imani")`.

- [ ] **Step 1: Write the failing tests** (HTTP, via `makeTestApp` + `signup` + `createProfile`):
  - `me is 404 profile-not-found before set-up`.
  - `creating a profile returns it with zero counts`: `{ handle: "imani", displayName: "Imani", bio: null, satellites: 0, orbiting: 0 }`.
  - `handles are stored lowercase`: create `"Imani_2"` → `handle: "imani_2"`; `GET /profiles/handle/IMANI_2` finds it.
  - `a handle taken in another case is 409 handle-taken`: second user creates `"IMANI"` after `"imani"` exists.
  - `a second create is 409 profile-exists`.
  - `bad input is 400`: handle `"ab"`, handle `"has space"`, a 51-char display name, a 161-char bio.
  - `set-up needs a session`: `POST /profiles/me` without cookies → 401.
  - `the handle "me" is just a handle`: create handle `"me"`; `GET /profiles/handle/me` returns it; `GET /profiles/me` still returns the caller's own.

- [ ] **Step 2: Run, expect FAIL**: `bun nx test @nauilabs/backend -- modules/orbit/profiles` → 404 on the new routes.

- [ ] **Step 3: Implement** the contracts, the `Profile` model (`Model.Class` with `userId` as the id column, `createdAt: Model.DateTimeInsert`, `deletedAt` nullable and hidden from JSON variants), the service (counts via `(SELECT COUNT(*) FROM follows WHERE followee_id = p.user_id)` and `... WHERE follower_id = ...`; lowercase the handle before insert/lookup; map `UniqueViolation` on `handle` → `HandleTaken`, on the primary key → `ProfileExists`; ignore rows with `deleted_at` set), routes, handlers and wiring (`OrbitApi.add(...)`, handler layers in `app.ts`, `Profiles.layer` in `appServices`).

- [ ] **Step 4: Run, expect PASS**, then backend typecheck.

- [ ] **Step 5: Commit** `feat(orbit): profiles: a user becomes a planet with a handle and display name`.

---

### Task 3: Posts and likes on the Orbit database

**Files:**
- Modify: `packages/contracts/src/orbit/posts/{requests,responses,errors}.ts`
- Create: `apps/backend/src/modules/orbit/posts/models/post.ts`
- Create: `apps/backend/src/modules/orbit/viewer.ts` (optional-session middleware)
- Modify: `apps/backend/src/modules/orbit/posts/services/posts.ts`, `routes.ts`, `handlers/*`, `handlers/index.ts`
- Create: `apps/backend/src/modules/orbit/posts/handlers/{unlike,delete}.ts`
- Modify: `apps/backend/src/app.ts` (replace `Posts.layerMemory` with `Posts.layer`; merge `ViewerLive` with the middleware layers)
- Rewrite: `apps/backend/src/modules/orbit/posts/__tests__/posts.test.ts`

**Interfaces:**
- Consumes: `Profiles.require` (Task 2), `OrbitSql`/`withOrbitSql` (Task 1), `AccessTokens.verify`, `accessCookie`, `CurrentUser`, `Authentication`.
- Produces:
  - Contracts:
    - `FieldWindow = Literals(["7d","30d","365d","all"])`; `FieldQuery = Struct({ window: optional(FieldWindow) })`.
    - `Post` gains `likedByMe: Boolean` and `author: Struct({ handle: String, displayName: String })`.
    - `NotYourPost` (403, `{ id }`).
  - `class Viewer extends Context.Service<Viewer, { readonly userId: Option<string> }>()("orbit/Viewer")`.
  - `OptionalAuthentication`: middleware on the `accessCookie` scheme that provides `Viewer`. An empty, invalid or expired credential gives `Option.none()`, never an error. `ViewerLive` is its layer.
  - `Posts` service:
    - `field(window: FieldWindow, viewer: Option<string>): Effect<ReadonlyArray<Post>>`: top-level (`parent_id IS NULL`), not deleted, `created_at >= now - window` unless `all`, passed through `rankFeed`.
    - `findById(id, viewer): Effect<Option<Post>>`: not deleted.
    - `create(authorId, input: NewPost): Effect<Post>`
    - `like(id, userId): Effect<Option<Post>>`: `INSERT ... ON CONFLICT DO NOTHING`; None if missing or deleted.
    - `unlike(id, userId): Effect<Option<Post>>`
    - `remove(id, userId): Effect<void, PostNotFound | NotYourPost>`: sets `deleted_at`.
  - Routes:
    - public, with `.middleware(OptionalAuthentication)`: `GET /posts?window=` → `Array<Post>`; `GET /posts/:id`.
    - writes, with `.middleware(Authentication)`, each declaring `ProfileRequired`:
      - `POST /posts` (201);
      - `POST /posts/:id/like`;
      - `DELETE /posts/:id/like`;
      - `DELETE /posts/:id` (204), which also declares `NotYourPost`.
    - Every write handler calls `Profiles.require(userId)` first.
  - `Post` queries join `profiles` for `author`, count `likes`, and compute `likedByMe` with `EXISTS (... user_id = ${viewer})` (false when no viewer).

- [ ] **Step 1: Rewrite the tests.** Users sign up, then `createProfile`. Use `app.client()` for a second person. Use `app.advance("8 days")` for the window tests.
  - **Reading and the window:**
    - `the Field is public and starts empty`.
    - `the Field shows the last 7 days by default`: post, advance 8 days, post again → default window has 1 post; `?window=30d` has 2; `?window=all` has 2.
    - `an unknown window is 400`: `?window=2d`.
    - `replies aren't in the Field`: insert an echo row directly via `OrbitSql` → not listed.
  - **Writing:**
    - `writing needs a session`: 401 for create, like, unlike and delete.
    - `writing needs a planet`: signed in, no profile → 403 `profile-required` on create and like.
    - `the signed-in user is the author`: body `authorId: "someone-else"` is ignored; the response has `author: { handle: "imani", displayName: "Imani" }`, `likes: 0` and `likedByMe: false`.
  - **Resonating:**
    - `resonating twice counts once`: like, like → `likes: 1, likedByMe: true`.
    - `taking it back`: unlike → `likes: 0, likedByMe: false`; unlike again → still 0.
    - `likedByMe is per viewer`: after A likes, B's `GET /posts/:id` shows `likes: 1, likedByMe: false`.
  - **Reads with a bad or expired session (Review Focus 5):**
    - `a garbage access cookie still reads`: `setCookie("access_token", "nope")` → `GET /posts` is 200.
    - `an expired session still reads`: advance past the access-token lifetime → `GET /posts` is 200 with `likedByMe: false`.
  - **Deleting (Review Focus 4):**
    - `only the author can delete`: B deletes A's post → 403 `not-your-post`.
    - `a deleted post is gone`: A deletes → 204; the Field no longer lists it; `GET /posts/:id`, like and unlike → 404 `post-not-found`.
  - **Persistence:**
    - `posts survive a new app instance on the same file`: two `makeTestApp` instances over one temp `ORBIT_DATABASE_URL` file. If wiring a file DB into the test layer isn't practical, test it at the service level with `runOrbit` and two layers over the same temp file.

- [ ] **Step 2: Run, expect FAIL**: `bun nx test @nauilabs/backend -- modules/orbit/posts`.

- [ ] **Step 3: Implement** contracts, the `Post` row model (`posts` table: `id` UUID insert, `authorId`, `content`, `parentId`, `rootId`, `branchedFromId`, `createdAt`, `deletedAt`), `Viewer`/`OptionalAuthentication`/`ViewerLive`, the SQL `Posts.layer` (delete `layerMemory` and its seed posts), routes, handlers and wiring. Window cutoff: `DateTime.now` minus 7/30/365 days, compared as ISO strings.

- [ ] **Step 4: Run, expect PASS**, then `bun nx run-many -t typecheck test lint -p @nauilabs/backend`. Expected failures: only the known login `TODO(you)` (lint + 1 test).

- [ ] **Step 5: Commit** `feat(orbit): posts and likes in the orbit database; resonate toggle, delete, Field window`.

---

### Task 4: Web services and author names

**Files:**
- Create: `apps/web/orbit/src/services/profiles.service.ts`, `apps/web/orbit/src/services/__tests__/profiles.service.spec.ts`
- Modify: `apps/web/orbit/src/services/launches.service.ts`
- Modify: `apps/web/orbit/src/features/field/lib/author.ts` (+ spec)

**Interfaces:**
- Consumes: contracts from Tasks 2–3; `orbitApi`, `problemTypeOf`.
- Produces:
  - `profileKeys = { all: ['orbit-profiles'], me: () => [...all, 'me'] }`
  - `getMyProfile()`: `queryOptions` resolving `Profile | null`; `null` on 404 `profile-not-found`; other errors throw; `staleTime: Infinity`, `retry: false`.
  - `createProfile()`: `mutationOptions` taking `NewProfile`; `onSuccess` sets `profileKeys.me()`.
  - `launches.service.ts`:
    - `getField(window: FieldWindow = '7d')` with key `launchKeys.field(window)`;
    - `resonate()` / `unresonate()`, each swapping the returned launch into every cached Field window (`setQueriesData({ queryKey: launchKeys.all })`);
    - `deleteLaunch()`, which removes the launch from every cached window.
  - `author.ts`: `authorLabel(launch: Launch): AuthorLabel` from `launch.author` (`name = displayName`, `handle = '@' + handle`, `initials = initialsOf(displayName)`). Delete `selfLabel` once nothing uses it; the UUID shortening goes.

- [ ] **Step 1: Write failing specs:**
  - `authorLabel uses the author's display name and @handle`: `{ handle: 'imani', displayName: 'Imani Okafor' }` → `{ name: 'Imani Okafor', handle: '@imani', initials: 'IO' }`.
  - `getMyProfile resolves null on profile-not-found`: mock `orbitApi.get` rejecting with an axios 404 whose body type is `problemType('profile-not-found')`.
  - `getMyProfile throws on other errors`: a 500 rejects.
- [ ] **Step 2: Run, expect FAIL**: `bun nx test @nauilabs/orbit`.
- [ ] **Step 3: Implement** as specified.
- [ ] **Step 4: Run, expect PASS**: `bun nx run-many -t typecheck test -p @nauilabs/orbit`. Typecheck errors in Field components that still call `authorLabel(id, me)` are fixed in Task 6. In this task, update the call sites only enough to compile.
- [ ] **Step 5: Commit** `feat(orbit-web): profile service, author names from the launch, field windows in the cache`.

---

### Task 5: Sign-up with a handle, and the planet set-up step

**Files:**
- Create: `apps/web/orbit/src/features/planet/components/PlanetSetupPage.tsx`
- Create: `apps/web/orbit/src/features/planet/lib/messages.ts` (+ `__tests__/messages.spec.ts`)
- Create: `apps/web/orbit/src/routes/_authenticated/setup.tsx`
- Modify: `apps/web/orbit/src/routes/_authenticated.tsx`, `apps/web/orbit/src/features/auth/components/SignUpPage.tsx`

**Interfaces:**
- Consumes: `getMyProfile`, `createProfile` (Task 4), `signUp`, `GlassInput`, `AuthShell`.
- Produces:
  - `planet/lib/messages.ts`:
    - `handleError(v): string | null`: empty → "Choose a handle."; fails `Handle` → "Use 3–20 letters, numbers or underscores.";
    - `displayNameError(v)`: empty → "Enter the name people will see."; over 50 → "Use 50 characters or fewer.";
    - `bioError(v)`: over 160 → "Use 160 characters or fewer.";
    - `profileFailure(error): { target: 'handle' | 'form'; message }`: `handle-taken` → handle, "That handle is taken. Try another."; unreachable/other → form, reusing the auth wording.
  - Route `/setup` (under `_authenticated`) renders `PlanetSetupPage`. It takes search params `handle?`, `displayName?` to prefill, and `redirect?`.
  - `_authenticated` `beforeLoad`: after the session check, `ensureQueryData(getMyProfile())`. If `null` and the path isn't `/setup`, redirect to `/setup` (passing `redirect`). If a profile exists and the path is `/setup`, redirect to `/`.

- [ ] **Step 1: Write failing specs** for `handleError`, `displayNameError`, `bioError`, `profileFailure` with the exact strings above (e.g. `handleError('ab')`, `handleError('has space')`, `handleError('imani_2')` → null; `profileFailure(axios 409 handle-taken)` → `{ target: 'handle', message: 'That handle is taken. Try another.' }`).
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.**
  - **Sign-up** gains Handle (with an `@` prefix, input lowercased as typed) and Display name fields above Email, validated with the functions above.
  - **On submit:** `signUp`, then `createProfile`.
    - On success, navigate to the redirect.
    - If `createProfile` fails, navigate to `/setup?handle=…&displayName=…` so the person is signed in with their input kept (Review Focus 2).
  - **`PlanetSetupPage`** uses `AuthShell` with the title "Set up your *planet.*" and the pitch "Pick the handle and name people will see when you launch." The form has Handle, Display name, optional Bio and a "Create planet" button. It shows a `profileFailure` message on the matching field.
- [ ] **Step 4: Run, expect PASS**: `bun nx run-many -t typecheck lint test -p @nauilabs/orbit`.
- [ ] **Step 5: Commit** `feat(orbit-web): sign-up asks for a handle; planet set-up for accounts without one`.

---

### Task 6: Field: real authors, resonate toggle, delete, zoom

**Files:**
- Modify: `apps/web/orbit/src/features/field/components/{FieldPage,LaunchCard,FieldPanel,FieldShell}.tsx`
- Create: `apps/web/orbit/src/features/field/lib/zoom.ts` (+ `__tests__/zoom.spec.ts`)
- Modify: `apps/web/orbit/src/features/field/lib/messages.ts` (+ spec)

**Interfaces:**
- Consumes: `getField(window)`, `resonate`, `unresonate`, `deleteLaunch`, `authorLabel(launch)`, `getMyProfile` (Task 4).
- Produces:
  - `zoom.ts`:
    - `ZOOM_LEVELS: ReadonlyArray<{ window: FieldWindow; label: string }>` = `[{'7d','7 days'}, {'30d','30 days'}, {'365d','1 year'}, {'all','Everything'}]`;
    - `nextWiderWindow(w): FieldWindow | null`.
  - `messages.ts`: `emptyField(window)`:
    - for `'all'`: "The Field is quiet. Be the first to launch.";
    - otherwise: "Nothing launched in the last {label}. Zoom out to see older launches."
  - **`FieldPage`:**
    - the zoom window is held in a route search param `zoom` (default `7d`) on `/_authenticated/`, so it survives reloads and back/forward;
    - the zoom control is a shadcn `ToggleGroup` labelled "Zoom";
    - the empty state shows `emptyField(window)` plus a "Zoom out" button when `nextWiderWindow` isn't null.
  - **`LaunchCard`:**
    - author from `authorLabel(launch)`;
    - the Resonate button has `aria-pressed={launch.likedByMe}` and calls `unresonate` when it's already pressed;
    - on your own launches (`launch.authorId === session.id`), a "Delete" item in a shadcn `DropdownMenu`, confirmed with a shadcn `AlertDialog` ("Delete this launch?" / "It disappears from the Field for everyone." / Cancel / Delete).
  - **`FieldShell`:** "you" shows your profile's display name and @handle.

- [ ] **Step 1: Write failing specs** for `nextWiderWindow` (`'7d'`→`'30d'`, `'365d'`→`'all'`, `'all'`→null) and `emptyField` (exact strings above).
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement**, adding any missing shadcn components to `@nauilabs/ui` with the shadcn CLI (`toggle-group`, `dropdown-menu`, `alert-dialog`).
- [ ] **Step 4: Run, expect PASS**: `bun nx run-many -t typecheck lint test build -p @nauilabs/orbit`. Then run both apps (backend on a spare port with a scratch `ORBIT_DATABASE_URL`, and Vite proxying to it). In a browser, check:
  - sign up with a handle → Field;
  - launch → shows your display name;
  - resonate, then resonate again → count goes back to 0;
  - delete;
  - zoom 7d → Everything;
  - an account without a profile lands on `/setup`.
- [ ] **Step 5: Commit** `feat(orbit-web): Field shows real authors, toggles resonance, deletes launches and zooms out`.

---

### Task 7: Docs and PR

**Files:**
- Modify: `apps/web/orbit/docs/terminology.md` (note that the Field zoom levels and Planet are built), `apps/web/orbit/docs/calling-the-api.md` (new problem types the web branches on: `profile-not-found`, `profile-required`, `handle-taken`)

- [ ] **Step 1:** Update the docs.
- [ ] **Step 2:** `bun nx run-many -t typecheck lint test build -p @nauilabs/backend,@nauilabs/orbit,contracts`, and record the results. Expected: only the login `TODO(you)` fails, in backend lint and 1 backend test.
- [ ] **Step 3:** `git branch -m feat/orbit-data-model`, push, then `gh pr create --base dev --assignee nauijohn` with the results in the body and the attribution line.
