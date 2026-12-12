# State management

State has exactly one owner. Decide which kind a piece of state is before you write any code.

| Kind               | What it is                                                                                      | Owner                         | Examples                                                       |
| ------------------ | ----------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------- |
| **Server state**   | Anything the backend returned that can be fetched again                                         | **TanStack Query**            | the signed-in user (`getSession`), the Field, a launch, a planet |
| **Client state**   | Anything only the browser knows, which must survive navigation or be read outside one component | **zustand** (`store/<scope>`) | feed audience filter, composer draft that survives navigation  |
| **Local UI state** | Ephemeral, belongs to one mounted component                                                     | `useState`                    | a form draft, which menu is open, "copied!"                    |

## The rule

**Server data lives only in the TanStack Query cache.** Never copy it into zustand, `useState` or context. When another component needs the same data, it calls the same query options again. The cache removes duplicate requests and keeps the data fresh.

**The parameters that select server data are client state.** They live in zustand and are passed into the query options. The query key includes them, so changing a parameter changes the key: new data is fetched, and data fetched before is served from the cache.

```text
zustand (store/feed)                 TanStack Query (services/launches.service)
  audience, cursor ──────────────▶     getFeed(params)
                                         queryKey: ["orbit-launches", "feed", params]
```

## The session is server state, so there is no auth store

The backend keeps both tokens in httpOnly cookies, which JavaScript can't read. So the browser can't know "am I signed in?" except by asking the server. The answer is `getSession()` in `services/auth.service.ts`: `GET /users/me`, where a 401 means signed out (`null`), not an error.

- Guards use `context.queryClient.ensureQueryData(getSession())` and redirect when it's `null`.
- Components that need the user read `useSuspenseQuery(getSession())` (or `getMe()` under `_authenticated`, where the user is known to exist).
- Signing in or out changes the session, so those mutations update or clear the `session` key. Nothing else does.

There is no `accessToken` in any store, and no `status: "unknown" | "authenticated"` flag. That flag would just be a second copy of `getSession()`.

## Worked example: a filtered feed

```ts
// store/feed/states.ts: data only
export const useFeedStore = create<FeedState>()(() => initialFeedState); // { audience: "everyone" }

// store/feed/actions.ts: plain functions, callable from anywhere, easy to test
export function setAudience(audience: FeedState["audience"]) {
  useFeedStore.setState({ audience });
}
export function toFeedQuery(state: FeedState): FeedQuery { /* only the params that narrow it */ }

// services/launches.service.ts: server state
export function getFeed(params: FeedQuery) {
  return queryOptions({
    queryKey: launchKeys.feed(params),
    queryFn: async () => parse(LaunchList, (await orbitApi.get("/launches", { params })).data),
    placeholderData: keepPreviousData,
  });
}

// features/feed/components/Feed.tsx: the component joins them
const params = useFeedStore(useShallow(toFeedQuery));
const feed = useQuery(getFeed(params));
```

The route's loader warms the same query with `toFeedQuery(useFeedStore.getState())`. The loader and the component build the same key, so they share one cache entry.

## Do / don't

| Do                                                                                                          | Don't                                                                                                   |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `useQuery(getLaunch(id))` in every component that needs it                                                    | `useLaunchesStore.setState({ launch: data })` after a fetch                                                  |
| Derive values during render                                                                                 | Store derived values, or sync them with `useEffect`                                                     |
| Put filters and paging in zustand and pass them to query options                                            | Keep them in `useState` when the list should keep its place after navigating away and back              |
| Invalidate in the service's `mutationOptions` (`onSuccess: (…, { client }) => client.invalidateQueries(…)`) | Patch the cache by hand in components, or refetch with `useEffect`                                      |
| Add call-site reactions with `mutate(input, { onSuccess })`                                                 | Override the service's `onSuccess` by spreading `{ ...doX(), onSuccess }`, which drops its invalidation |
| Write actions as plain exported functions in `actions.ts`                                                   | Put actions inside the `create()` call, or call `setState` from components                              |
| Keep a form draft in `useState` and validate on submit                                                      | Mirror every keystroke into a global store                                                              |

## The exception: values the server returns once

A value the server returns only once is client state, even though it came from a response, because no later read can return it. Such values go in zustand, in memory only, and are cleared when dismissed and on sign-out.

## Sign-out resets everything

`useSignOut` (in `features/auth/hooks/`) calls the logout mutation, then always does all of these, even if the request failed:

- resets every store (`reset<Scope>()`)
- calls `queryClient.clear()`
- navigates to sign-in

The next user must not see the last user's cached data.

## Persistence

zustand stores are in memory by default. Persist one with `persist` only when the value is harmless to keep and should survive a reload by design (a theme). Never persist tokens, secrets or server data.

## Query keys

Every service exports a key factory, and every key starts with the domain's root:

```ts
export const launchKeys = {
  all: ["orbit-launches"] as const,
  feeds: () => [...launchKeys.all, "feed"] as const,
  feed: (params: FeedQuery) => [...launchKeys.feeds(), params] as const,
  detail: (id: string) => [...launchKeys.all, "detail", id] as const,
};
```

Invalidate by the narrowest prefix that covers what changed. For example, resonating with a post invalidates `detail(id)` and `feeds()`.

## Query client defaults

```ts
new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })
```

Hover-preloading (`defaultPreload: "intent"`) warms a query, and the component then reads it when it mounts. With a `staleTime` of 0, the mount would refetch what the preload just fetched. Keep `defaultPreloadStaleTime: 0` on the router, so Query alone decides freshness.
