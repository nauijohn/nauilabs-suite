# Calling the API

Components never call the backend. They use a service's query or mutation options, the service uses an api instance, and the api instance handles base URLs, cookies and refresh.

## The backend, as the browser sees it

| Backend API | Base path              | Instance                  |
| ----------- | ---------------------- | ------------------------- |
| Platform    | `/api/platform/v1`     | `apis/platform.api.ts`    |
| Tangent     | `/api/tangent/v1`      | `apis/tangent.api.ts`     |

- **Same origin only.** In development, Vite proxies `/api` to the backend (`server.proxy: { "/api": "http://localhost:3000" }`). In production, the app and `/api` are served from one origin. The auth cookies are `SameSite`, `httpOnly` and scoped to `Path=/api` (access) and `Path=/api/platform/v1/auth` (refresh). That only works when the browser sees the API as the app's own origin. So the base URL is a path, never `http://…`, and there is no CORS setup.
- **No tokens in JavaScript.** The browser attaches the cookies by itself. No `Authorization: Bearer` header, no token in a store, nothing in `localStorage`.

## The api instance

Every instance is made by one factory in `apis/`, so they share one refresh:

```ts
// apis/client.ts
export function createApi(baseURL: string) {
  const api = axios.create({ baseURL, withCredentials: true });
  api.interceptors.response.use(undefined, async (error: AxiosError) => {
    const request = error.config as RetryableConfig | undefined;
    if (!request || error.response?.status !== 401 || request.retried || isAuthRoute(request)) {
      throw error;
    }
    request.retried = true;
    if (!(await refreshOnce())) throw error;
    return api(request);
  });
  return api;
}

// apis/platform.api.ts
export const platformApi = createApi("/api/platform/v1");
// apis/tangent.api.ts
export const tangentApi = createApi("/api/tangent/v1");
```

### Refresh on 401, exactly once at a time

The access cookie lasts 15 minutes. When a request gets a 401, the instance calls `POST /api/platform/v1/auth/refresh`. That answers 204 and sets new cookies. Then the instance retries the original request once.

```ts
let refreshing: Promise<boolean> | null = null;

/** One refresh in flight at a time; every 401 waits on it. */
export function refreshOnce(): Promise<boolean> {
  refreshing ??= axios
    .post("/api/platform/v1/auth/refresh") // raw axios: no interceptor, no retry loop
    .then(() => true, () => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}
```

**Why only one refresh:** the backend rotates the refresh token every time it's used. Two refreshes at once would both present the same token. The backend allows that within a 10-second grace window. Outside that window it treats the second use as stolen-token reuse and **revokes the whole login**. A page that fires four requests when the access cookie has expired must therefore refresh once, not four times.

**Never refresh on the auth routes.** On `/auth/login`, `/auth/signup`, `/auth/refresh` and `/auth/logout`, a 401 means "these credentials are wrong", not "your access cookie expired". Retrying would hide the real answer.

## Services

One file per backend domain in `services/`. Each one exports:

- a **key factory** ([state-management.md](./state-management.md#query-keys))
- functions returning **`queryOptions`** (reads) and **`mutationOptions`** (writes)
- the **invalidation** each mutation implies, in that mutation's `onSuccess`

```ts
// services/auth.service.ts
export const authKeys = { all: ["platform-auth"] as const, session: () => [...authKeys.all, "session"] as const };

/** GET /users/me. A 401 here means signed out, so it resolves null instead of failing. */
export function getSession() {
  return queryOptions({
    queryKey: authKeys.session(),
    queryFn: async () => {
      try {
        return parse(UserResponse, (await platformApi.get("/users/me")).data);
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) return null;
        throw error;
      }
    },
    staleTime: Infinity, // changes only through sign-in / sign-out, which update it
    retry: false,
  });
}

/** POST /auth/login with HTTP Basic credentials; the response sets both cookies. */
export function signIn() {
  return mutationOptions({
    mutationKey: [...authKeys.all, "sign-in"],
    mutationFn: async ({ email, password }: SignInInput) =>
      parse(UserResponse, (await platformApi.post("/auth/login", null, {
        headers: { Authorization: basicAuthHeader(email, password) },
      })).data),
    onSuccess: (user, _input, _result, { client }) => client.setQueryData(authKeys.session(), user),
  });
}
```

- **Login uses HTTP Basic:** credentials go in the `Authorization` header, not the body. Build it with `basicAuthHeader()` from `lib/basic-auth.ts`. It encodes the email and password as UTF-8 before base64. Passwords may contain `:` and non-ASCII characters, and both must survive the trip.
- **Sign-in sets the session directly:** `setQueryData(session, user)` saves a refetch, because the response already contains the user.
- **Sign-up also signs in:** the backend sets cookies on signup, so the signup mutation sets the session the same way.

## Parse every response

Every `queryFn` and `mutationFn` passes the response body through a schema before returning it (`parse(Schema, data)`). Nothing typed by hand, and nothing cast with `as`:

- **Where the schemas live:** in the backend's client-safe contracts (`apps/backend/src/**/contracts/{requests,responses,errors}.ts`). These are Effect Schemas that import only `effect`.
- **No hand-written copies:** don't redefine a shape in the frontend. If the shape you need isn't exported, add it to the backend contract.
- **One import path:** importing straight from `apps/backend` breaks app boundaries in Nx. The contracts move to a shared package (`packages/contracts`) before the first service is written. Until then, this rule is blocked, not waived.

## Errors

The backend answers errors as RFC 9457 `application/problem+json`: `{ type, title, status, detail?, ... }`. Branch on **`type`**, not on the status or the message:

```ts
// lib/api-error.ts
export function problemType(error: unknown): string | null {
  return isAxiosError(error) ? (error.response?.data as { type?: string } | undefined)?.type ?? null : null;
}
```

- **Field and screen errors:** map problem types (`…/email-taken`, `…/invalid-credentials`, `…/rate-limited`) to messages in `features/<domain>/lib/`. A 400 from schema validation names the field that failed.
- **Rate limits:** a 429 carries a `Retry-After` header. Show the wait time, and don't retry automatically.
- **Network errors:** no `response` at all means the API couldn't be reached. Say that, rather than "something went wrong".

## Routes and guards

```ts
// routes/_authenticated.tsx
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(getSession());
    if (!user) throw redirect({ to: "/sign-in", search: { redirect: location.href }, replace: true });
  },
});
```

- **Expired access cookies:** a guard doesn't need a separate startup refresh. `getSession()` goes through the api instance, so an expired access cookie is refreshed and the request retried before the guard sees the answer.
- **Redirect targets:** pass them through a same-origin check (`lib/safe-redirect.ts`) before navigating, so a crafted `?redirect=https://evil.example` link can't send users off-site after signing in.
