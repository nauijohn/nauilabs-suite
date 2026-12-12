# Orbit echoes: design

Status: approved in conversation ("do it", 2026-12-12). Short design: it
builds on the data model in `2026-12-12-orbit-data-model-design.md` and the
terms in `apps/web/orbit/docs/terminology.md`.

## Intent

An **echo** is someone answering a launch ("a launch goes out, an echo comes
back from it"). Today launches can only be resonated with; there is no
conversation. This build lets people read and write echoes, end to end.

Orbit exists to get away from endless scrolling, so a conversation must not
turn the Field into a longer feed.

## Goals

- Read a launch's echoes and echo back, from the Field and from a page of its own.
- Every launch shows how many echoes it has.
- Echoes behave like small launches: resonate with one, delete your own.

## Non-goals (next builds)

- **Ripples** (an echo of an echo) and **drifts**. The thread view is shaped
  so ripples slot in under each echo later.
- Notifications ("Unread activity") and live updates.
- Paging long threads: a thread loads whole, like a Field window.

## Anti-goals

- Echoes appearing in the Field as items of their own.
- Opening a conversation pushes the rest of the Field away (no inline expansion).

## Approaches considered

1. Inline under the card in the Field: quick, but the Field grows as threads open.
2. A page per launch (`/launches/:id`): linkable, roomy, but leaves the Field.
3. A side panel over the Field: keeps your place, linkable through `?launch=`.

**Chosen: 2 and 3 together** (user: "maybe both?", then "do it").
- In the Field, "Echo" opens the side panel.
- The panel has an "Open" link to the launch's page. That page is the link
  you share.
- On phones (below the `md` breakpoint) "Echo" goes straight to the page.
- Both use one thread view: the launch, its echoes, and an echo box.

## Behaviour (decided)

- **Order:** echoes read oldest first, like a conversation.
- **Content:** same rules as a launch: trimmed, 1–280 characters.
- **Who:** anyone can read; writing needs a planet (403 `planet-required`).
- **Targets:** you can only echo a top-level launch (a drift counts once
  drifts exist). Echoing an echo is refused until ripples exist:
  409 `echo-target-invalid`, "You can only echo a launch".
- **Resonate and delete** work on echoes through the existing launch
  endpoints, since an echo is a launch row. Only its planet can delete it.
- **Deleting a launch hides its echoes:** its thread answers 404, like the launch.
- **Counts:** `echoes` counts the launch's non-deleted echoes.
- The Field query is unchanged: it shows only launches with no parent.

## API

Echoes are `launches` rows with `parent_id` = `root_id` = the launch. No
schema change.

| Route | Auth | Answer |
|---|---|---|
| `GET /launches/:id/echoes` | optional (fills `resonatedByMe`) | 200 `Launch[]` oldest first; 404 `launch-not-found` if the launch is missing or deleted |
| `POST /launches/:id/echoes` `{ content }` | cookie + planet | 201 `Launch`; 404 `launch-not-found`; 409 `echo-target-invalid`; 403 `planet-required` |

The `Launch` contract gains:
- `parentId: string | null`: the launch an echo answers; null on a launch.
- `echoes: number`.

## Web

- **Services** (`launches.service.ts`):
  - `getLaunch(id)` and `getEchoes(id)` queries.
  - `createEcho()`: appends the echo to the thread's cache and adds one to
    the launch's `echoes` everywhere it's cached.
  - resonate, unresonate and delete update every cached copy: Field
    windows, threads and single launches. Deleting an echo takes one off the
    parent's count.
- **Routes:**
  - The Field's `?launch=<id>` opens the side panel.
  - `/launches/$launchId` is the launch page.
- **Components** (in `features/field`):
  - `LaunchCard` gains "Echo N" (opens the panel, or the page on phones),
    and a compact form used for echoes, which has no Echo button and says
    "Delete this echo?".
  - `EchoThread`: the launch, its echoes, empty and error states, and the composer.
  - `EchoComposer`.
  - `LaunchSheet`: shadcn `Sheet`, right side, with "Open".
  - `LaunchPage`: back to the Field, then the thread.
- **Copy:**
  - Empty thread: "No echoes yet. Be the first to echo back."
  - Composer placeholder: "Echo back…", button "Echo".
- `terminology.md`: Echo becomes **Built**; the echo routes are documented.

## Left to the builder

The exact panel width and glass styling (stay within the shell's look),
skeletons, focus handling when the panel opens (focus moves into it and
returns to the Echo button on close, which the Sheet primitive does by
default).
