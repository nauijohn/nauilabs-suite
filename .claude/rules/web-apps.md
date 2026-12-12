---
paths:
  - "apps/web/**"
---

# Web apps: read the rules first

Before adding or changing a page, component, piece of state or API call in `apps/web/`, read `apps/web/tangent/docs/`:

- [architecture.md](../../apps/web/tangent/docs/architecture.md): folders, layers, import direction, tests
- [state-management.md](../../apps/web/tangent/docs/state-management.md): server state in TanStack Query, client state in zustand, never both. The session is a query; there is no auth store.
- [calling-the-api.md](../../apps/web/tangent/docs/calling-the-api.md): same-origin `/api`, cookie auth, one refresh at a time on 401, services return `queryOptions`/`mutationOptions`, every response parsed by a contract schema, RFC 9457 errors keyed by `type`
- [styling.md](../../apps/web/tangent/docs/styling.md): shadcn components from `@nauilabs/ui` first, Tailwind v4 classes for all styling, CSS only in `apps/web/tangent/src/styles.css` and `packages/ui/src/styles/globals.css`

Non-negotiable:
- Components never call axios. Services never export hooks.
- No token is ever read, stored or persisted in JavaScript.
- Server data is never copied into zustand or `useState`.
- No `.css` files, CSS modules or `style={{}}` in app code. Style with Tailwind classes on shadcn components.
