# Architecture

Each folder in `src/` has one job. If you can't tell where a file belongs, the table below decides it.

```text
src/
  apis/              axios instances and interceptors          platform.api.ts, orbit.api.ts
  services/          TanStack Query options per backend domain  auth.service.ts, launches.service.ts
  store/<scope>/     zustand client state                       feed/{states,actions}.ts
  routes/            TanStack Router file routes (thin)         _authenticated/index.tsx
  features/<domain>/ the UI and logic for one domain
    components/                                                 PostCard.tsx
    hooks/           only when a component needs composed behaviour (useSignOut)
    lib/             pure functions: no React, no I/O           handle-rules.ts
  components/        UI used by more than one feature           Avatar, TextField
  lib/               pure helpers used by more than one feature api-error.ts, basic-auth.ts
```

## Layers

| Layer                          | Owns                                                                                                                                                       | Never                                                     |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `routes/`                      | Path, params, search validation, guards (`beforeLoad`), and warming the cache (`loader` → `ensureQueryData` / `prefetchQuery`). Renders one feature component. | Contain markup beyond a layout wrapper, or call an api.   |
| `features/<domain>/components` | What the domain looks like. Reads queries with `useQuery(getX())` and writes with `useMutation(doX())`.                                                    | Create a zustand store or call axios directly.            |
| `features/<domain>/lib`        | Pure derivations. Unit tested.                                                                                                                             | Import React or services.                                 |
| `services/`                    | One file per backend domain: a key factory, functions returning `queryOptions` / `mutationOptions`, and their cache invalidation.                          | Export hooks or hold state.                               |
| `apis/`                        | The axios instances: base URL per backend API, and refresh-then-retry on 401.                                                                              | Hold domain-specific code.                                |
| `store/<scope>/`               | Client state ([state-management.md](./state-management.md)). `states.ts` holds data and `actions.ts` holds plain functions.                                | Hold anything the server returned that can be fetched again. |
| `components/`                  | Building blocks shared across features, built on `@nauilabs/ui` primitives.                                                                                     | Import from `features/`.                                  |

A worked example is a planet's map (the Field, and every profile): `features/field/lib/map.ts` decides where every satellite and launch sits (pure, unit tested), `FieldMap.tsx` only draws what it is given, and `FieldMapView.tsx` is the one place that reads the queries. The map is drawn in 3D (`FieldMap3D.tsx`, three.js through `@react-three/fiber`) where the browser has WebGL: `lib/map3d.ts` lifts the same distances and angles into space, and `map3d/` holds the scene and its shaders. It is a lazy chunk, so three.js is downloaded only when the Map view is opened. Without WebGL, or if the scene fails, `FieldMap.tsx` is shown instead.

## Import direction

```text
routes → features → components, lib
           ↓
        services → apis
           ↓
         store
```

- A feature never imports another feature. If two features need the same thing, move it to `components/` or `lib/`.
- `components/` and `lib/` import nothing from `features/`, `routes/` or `services/`.
- Import across folders with the package's subpath aliases (`#components/*`, `#lib/*`, `#hooks/*`, and `#services/*`, `#store/*`, `#apis/*`, `#features/*` as those folders appear). Import within a feature with `./` or `../`.
- Response shapes come from `@nauilabs/contracts`, never written by hand. See [calling-the-api.md](./calling-the-api.md#parse-every-response).

## Naming

- Components are `PascalCase.tsx`, one exported component per file. Small private helpers in the same file are fine.
- Services are `<domain>.service.ts`, with functions named for what they do: `getField`, `createLaunch`, `signUp`.
- APIs are `<backend-api>.api.ts`, one per backend API: `platform.api.ts`, `orbit.api.ts`.
- Store scopes are `store/<scope>/states.ts` (with `use<Scope>Store` and `initial<Scope>State`) and `store/<scope>/actions.ts`.
- Routes follow TanStack Router file conventions. `routeTree.gen.ts` is generated, so don't edit it. Commit it.

## Tests

Tests live beside the code they cover, in `__tests__/*.spec.ts`, and run under Vitest (`bun nx test @nauilabs/orbit`). Test:

- every store's actions (`store/<scope>/__tests__/actions.spec.ts`)
- every pure function in `lib/` and `features/<domain>/lib/`
- anything that derives UI state from server data
- `apis/`: refresh-on-401 runs once for concurrent requests, and is skipped on the auth routes

Components are checked in the running app.

## Adding a page: checklist

1. Make sure the backend endpoint exists and its schemas are in `@nauilabs/contracts`.
2. Add or extend `services/<domain>.service.ts` with a key factory and `queryOptions` / `mutationOptions`.
3. Add a `store/<scope>/` only if the page has client state ([state-management.md](./state-management.md)).
4. Put components in `features/<domain>/components`, built from `@nauilabs/ui` primitives.
5. Add a thin route in `routes/` whose loader warms the query.
6. Write tests for the store actions and `lib/`, then run `bun nx run-many -t typecheck lint test -p @nauilabs/orbit`.
