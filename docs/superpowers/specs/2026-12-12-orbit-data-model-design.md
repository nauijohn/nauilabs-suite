# Orbit Data Model: Design

Date: 2026-12-12
Status: Draft for approval (builder check done)

## Intent

Orbit by NauiLabs is a social app built to get away from endless scrolling.
Each person is a **Planet**; the people who follow them are **Satellites**
orbiting it; each thought they post is a **Launch** that leaves the planet and
drifts outward as it ages. A feed (the Field) exists, but the point is a
picture: who orbits you, and where your thoughts have gone.

Today Orbit has no storage of its own. Launches live in an in-memory `Map`
inside the backend process (`modules/orbit/posts/services/posts.ts`), so every
restart wipes them, and a "like" is a bare counter that one person can bump
without limit. This design gives Orbit its own database and the tables behind
Planets, Launches, Resonances and Satellites, shaped so that Echoes, Ripples
and Drifts fit without changing those tables later.

## Vocabulary

User-facing words come from `apps/web/orbit/docs/terminology.md`. Per its rule,
**the backend, contracts and database keep generic names**:

| On screen | In the database and API |
|---|---|
| Planet (a user in Orbit) | `profiles` |
| Launch | `posts` |
| Echo (comment), Ripple (reply to an echo) | a `posts` row with `parent_id` |
| Drift (a side conversation that becomes its own) | a `posts` row with `branched_from_id` |
| Resonate | `likes` |
| Satellite / Orbiting / Binary | `follows` (a Binary is two rows) |

## Goals

- Orbit data lives in **its own database**, separate from the suite's
  platform database (users, refresh tokens).
- Launches are **kept forever**. Fading off the map is visual only.
- One resonance per person per launch, which they can take back.
- Following is **one-way**, with no requests or approval. Mutual follows
  (Binary) are derived, not stored.
- Echoes, ripples and drifts are posts in the same table (decided: "everything
  is a launch"), so resonating, deleting and loading work the same for all.

## Non-goals (this design)

- **Topics.** On the map, distance means age, not subject. Grouping launches by
  subject can be added later as a new table; nothing here blocks it.
- **Beams** (direct messages). They need their own tables and access rules and
  get their own design.
- Editing launches. A launch is fixed once sent.
- Blocking, muting, private planets, media attachments, notifications.
- Account deletion across both databases (no account deletion exists yet; see
  Open items).

## Anti-goals

- Orbit tables must not be added to the platform database, and Orbit code must
  not query the platform `users` table directly beyond what the platform
  services already expose.
- No feature may silently lose launches: there is no automatic expiry.

## Constraints

- Follows the backend's portable-SQL rules (`migrations/sqlite/index.ts`):
  app-generated UUIDs, ISO-8601 UTC `TEXT` timestamps, no booleans (nullable
  timestamps instead), no `AUTOINCREMENT`/rowid reliance. Everything here must
  translate to Postgres unchanged.
- Records are `Model.Class` models in `modules/orbit/<resource>/models/`; the
  SQL client maps `snake_case` columns to `camelCase` fields.
- Shared request/response schemas stay in `@nauilabs/contracts/orbit/...`.
- **Two databases cannot share a transaction or a foreign key.** Every user id
  in the Orbit database is the platform `users.id`, stored as text without a
  cross-database foreign key.

## Approaches considered (for echoes, ripples, drifts)

1. **Everything is a post (chosen).** Echoes and ripples are posts with a
   `parent_id`; a drift is a new top-level post with `branched_from_id`. One
   table: likes, deletion and loading are written once, and the Field is "posts
   with no parent". Cost: nesting rules (a ripple cannot have ripples) live in
   code and `CHECK`s rather than in table shape.
2. **Separate `posts` and `comments` tables.** Clearer per-kind rules, but likes
   would have to point at two kinds of row, and most code is written twice.
3. **Only the four core tables now, decide later.** Fastest today, but adding
   echoes would probably mean altering `posts`.

The user picked 1, matching Orbit's idea that every thought is a launch.

## The Orbit database

- Configured by **`ORBIT_DATABASE_URL`**, default `file:data/orbit.sqlite`
  (same `file:` scheme rules as `DATABASE_URL` in `db.ts`).
- Its **own migrations** (e.g. `migrations/orbit/sqlite/index.ts`) and its own
  migration bookkeeping table, run at startup like the platform's.
- Orbit services depend on an **Orbit-specific SQL service**, not the platform
  `SqlClient`, so the two cannot be mixed up by the type checker. How that
  service is defined (a dedicated tag wrapping a second `SqliteClient`) is the
  builder's call.
- Tests get an in-memory Orbit database per test, like `test/db.ts` does for
  the platform.

## Entity relationships

```mermaid
erDiagram
    PLATFORM_USERS ||..o| PROFILES : "user_id (no FK: other database)"
    PROFILES ||--o{ POSTS : "writes (author_id)"
    PROFILES ||--o{ LIKES : "resonates (user_id)"
    POSTS ||--o{ LIKES : "receives (post_id)"
    PROFILES ||--o{ FOLLOWS : "orbits (follower_id)"
    PROFILES ||--o{ FOLLOWS : "is orbited by (followee_id)"
    POSTS |o--o{ POSTS : "echo / ripple (parent_id)"
    POSTS |o--o{ POSTS : "thread (root_id)"
    POSTS |o--o{ POSTS : "drift (branched_from_id)"

    PROFILES {
        text user_id PK "platform users.id"
        text handle UK "lowercase"
        text display_name
        text bio "nullable"
        text created_at
        text deleted_at "nullable"
    }
    POSTS {
        text id PK "uuid"
        text author_id FK "profiles.user_id"
        text content
        text parent_id FK "nullable: echo/ripple"
        text root_id FK "nullable: top of thread"
        text branched_from_id FK "nullable: drift"
        text created_at
        text deleted_at "nullable"
    }
    LIKES {
        text post_id PK, FK
        text user_id PK, FK
        text created_at
    }
    FOLLOWS {
        text follower_id PK, FK "the satellite"
        text followee_id PK, FK "the planet"
        text created_at
    }
```

The dotted line is the only link to the platform database, and nothing enforces
it at the database level. Every other line is a real foreign key inside the
Orbit database.

### `profiles`: a Planet

| Column | Type | Rules |
|---|---|---|
| `user_id` | TEXT PK | The platform `users.id`. One profile per user. |
| `handle` | TEXT NOT NULL UNIQUE | 3–20 chars, `[a-z0-9_]`, stored lowercase. |
| `display_name` | TEXT NOT NULL | 1–50 chars after trimming. |
| `bio` | TEXT NULL | Up to 160 chars. |
| `created_at` | TEXT NOT NULL | When they joined Orbit. |
| `deleted_at` | TEXT NULL | Set when the planet is removed; see Open items. |

- **A user becomes a Planet the first time they use Orbit, not at platform
  sign-up.** The two databases can't be written atomically, so a platform user
  without a profile is a normal state. Orbit's sign-up page creates the
  platform user and then the profile; a suite user arriving from another app is
  asked for a handle and display name on their first Orbit visit.
- Every Orbit write (posting, liking, following) requires the caller to have a
  profile. Without one, the API answers with a problem error the web app turns
  into the "set up your planet" step.

### `posts`: Launches, Echoes, Ripples, Drifts

| Column | Type | Rules |
|---|---|---|
| `id` | TEXT PK | App-generated UUID. |
| `author_id` | TEXT NOT NULL → `profiles.user_id` | From the session, never the request body. |
| `content` | TEXT NOT NULL | 1–280 chars after trimming (existing `PostContent`). |
| `parent_id` | TEXT NULL → `posts.id` | Set for echoes and ripples. |
| `root_id` | TEXT NULL → `posts.id` | The top-level launch of the thread; null on top-level posts. |
| `branched_from_id` | TEXT NULL → `posts.id` | Set on a drift: the echo or ripple it grew out of. |
| `created_at` | TEXT NOT NULL | Drives the map's day rings and Field order. |
| `deleted_at` | TEXT NULL | Soft delete. |

**Kinds, by which columns are set:**

| Kind | `parent_id` | `root_id` | `branched_from_id` |
|---|---|---|---|
| Launch | null | null | null |
| Drift | null | null | set (an echo or ripple) |
| Echo | a launch or drift | = `parent_id` | null |
| Ripple | an echo | the echo's `root_id` | null |

**Rules:**

- `CHECK (parent_id IS NULL OR branched_from_id IS NULL)`: a post is either a
  reply or a drift, never both.
- `CHECK ((parent_id IS NULL) = (root_id IS NULL))`.
- At most two levels: a ripple's parent must be an echo, and nothing may reply
  to a ripple. Enforced in the service when the post is created.
- A drift is a top-level post: it shows in the Field and on the map like any
  launch, and links back to where it came from.
- **Deleting** sets `deleted_at`. Deleted posts are hidden everywhere. Replies
  under a deleted post stay, and the deleted one shows as "removed" in its
  thread so the conversation still reads.
- `root_id` exists so a whole thread loads in one indexed query instead of a
  recursive walk.

**Indexes:**

- `(author_id, created_at)`: a planet's launches, newest first (profile, map).
- `(created_at) WHERE parent_id IS NULL`: the Field (top-level posts only).
  Partial indexes work in SQLite and Postgres.
- `(root_id, created_at)`: a thread.
- `(parent_id)`: echo/ripple counts.
- `(branched_from_id)`: drifts from a post.

**The map's and the Field's time window** is a query on `created_at`, not a
stored state. By default both show the last 7 days. The user can **zoom out**
to see older launches (decided by the user): the window widens and older
launches come back into view. Nothing is archived or moved.

### `likes`: Resonances

| Column | Type | Rules |
|---|---|---|
| `post_id` | TEXT NOT NULL → `posts.id` | |
| `user_id` | TEXT NOT NULL → `profiles.user_id` | From the session. |
| `created_at` | TEXT NOT NULL | |

- Primary key `(post_id, user_id)`: one resonance per person per post.
- Resonating twice is a no-op, not an error. Taking it back deletes the row.
  This is a toggle with no history, so a hard delete is fine here.
- Index `(user_id, created_at)`: "what I resonated with".
- You may resonate with your own launch (my call; easy to forbid later).
- The `likes` number in the existing `Post` response becomes
  `COUNT(*) FROM likes` for that post.

### `follows`: Satellites

| Column | Type | Rules |
|---|---|---|
| `follower_id` | TEXT NOT NULL → `profiles.user_id` | The satellite. |
| `followee_id` | TEXT NOT NULL → `profiles.user_id` | The planet being orbited. |
| `created_at` | TEXT NOT NULL | Orbiting since. |

- Primary key `(follower_id, followee_id)`.
- `CHECK (follower_id <> followee_id)`: you can't orbit yourself.
- Index `(followee_id, created_at)`: "my satellites".
- A **Binary** is when both `(a, b)` and `(b, a)` exist; it's derived at read
  time.
- Unfollowing deletes the row (hard delete, same reasoning as likes).

## Counts

Satellite, orbiting, resonance and echo counts are computed with `COUNT(*)` on
the indexes above. If a count shows up as slow, add a stored total then.

## What changes in existing code

- **Posts service**: the in-memory `Map` is replaced by SQL against the Orbit
  database. `rankFeed` stays the user's `TODO(you)`, now fed by a query.
- **Post contract** (`@nauilabs/contracts/orbit/posts/responses`): keeps
  `id, authorId, content, likes, createdAt`, with `likes` now counted, and
  gains `likedByMe` and `author: { handle, displayName }` (below). Other new fields (`parentId`, `rootId`, `branchedFromId`, author handle and
  name) are added when echoes and profiles reach the web app.
- **Like endpoint** (`POST /posts/:id/like`) becomes idempotent, and a matching
  `DELETE /posts/:id/like` takes a resonance back.
- **Profile endpoints** (my call, under `/api/orbit/v1`):
  - `GET /profiles/me`: your profile, or 404 `profile-not-found` if you have
    none (the web app sends you to the set-up step on that answer).
  - `POST /profiles/me`: create it (handle, display name, optional bio). A
    taken handle is 409 `handle-taken`; a second create is 409
    `profile-exists`.
  - `GET /profiles/handle/:handle`: anyone's profile by handle. A separate
    path segment, so no handle (not even `me`) can collide with `/me`.
  - The profile response carries the stored fields plus `satellites` and
    `orbiting` counts, which the map will need.
- **"Profile required" on writes** (posting, liking, following): 403 with
  problem type `profile-required`. The web app branches on that `type` to show
  the "set up your planet" step.
- **Resonance state** (my call): `Post` gains `likedByMe: boolean`. The read
  routes (`GET /posts`, `GET /posts/:id`) accept an optional session: signed
  in, `likedByMe` reflects the caller; signed out, it is `false`. Without it
  the web app can't show the toggle or choose between POST and DELETE.
- **Deleting a launch** (my call): `DELETE /posts/:id`, author only (403
  otherwise), sets `deleted_at`. A deleted post is 404 `post-not-found` on
  `GET /posts/:id` and on like/unlike, and is left out of the Field. The
  "removed" stub inside threads arrives with the echo endpoints.
- **Field window** (user decision; levels are my call): `GET /posts?window=`
  one of `7d` (default), `30d`, `365d`, `all`. The Field returns the top-level
  posts in that window, ranked by `rankFeed`, with no paging: the window is
  the limit. Zooming out is how you see more, not scrolling. An unknown value
  is a 400.
- **Seed posts**: the in-memory sample posts are dropped (they can't satisfy
  the `profiles` foreign key); tests create their own data.

## Web app changes (in this build; user decision)

- **Sign-up** asks for @handle and display name alongside email and password.
  It creates the platform user, signs in, then creates the profile. If the
  profile step fails (say, the handle was taken in between), the person lands
  on the set-up step with their input kept, already signed in.
- **"Set up your planet" step**: shown when `GET /profiles/me` answers
  `profile-required`, or when a write does. Asks for handle, display name and
  optional bio. Applies to existing accounts and suite users from other apps.
- **Launches show the author's display name and @handle** instead of the email
  fragment or id (`features/field/lib/author.ts`). The `Post` response gains
  `author: { handle, displayName }` for this.
- **Resonate becomes a toggle** using `likedByMe`.
- **Delete** on your own launches.
- **Zoom control on the Field**: 7 days / 30 days / 1 year / everything,
  default 7 days. The empty state at 7 days offers zooming out.
- New services (`profiles.service.ts`) and contracts follow the existing web
  rules (`apps/web/orbit/docs/`): services return `queryOptions` /
  `mutationOptions`, every response decoded by a contract schema, user-facing
  words from `terminology.md`.

## Scope of the first build

1. The Orbit database: config, connection, migrations, test layer.
2. All four tables, created in full (including `parent_id`, `root_id`,
   `branched_from_id`), so later features don't need to alter `posts`.
3. Profiles: model, service, the endpoints above, and the "profile required"
   rule on writes.
4. Posts and likes moved onto SQL, with the like toggle.
5. Tests for each rule above (unique handle, one like per person, can't follow
   yourself, reply depth, soft delete hides, Field window).
6. The web app changes above, with specs for new logic.

Follow endpoints and echo/ripple/drift endpoints are the next build. Their
tables exist from step 2.

## Left to the builder

- How the Orbit SQL service is defined in Effect, and its file layout, within
  the existing per-resource convention.
- Migration ids and names.
- Exact problem-error type names other than `handle-taken`.
- Whether `ON DELETE` actions are set on the internal foreign keys (soft delete
  means rows are rarely removed; `likes` and `follows` rows can cascade).

## Open items (not blocking this build)

- **Account deletion** across both databases: when a platform user is deleted,
  their Orbit profile must be removed or anonymised. Needs a platform-level
  deletion flow first.
- **Topics**: if subject grouping is wanted later, it's a new table linking
  posts to topics.
- **Beams**: separate design.
