---
paths:
  - "apps/web/**"
---

# Web apps: read the rules first

Before adding or changing a page, component, piece of state or API call in `apps/web/`, read `apps/web/orbit/docs/`:

- [architecture.md](../../apps/web/orbit/docs/architecture.md): folders, layers, import direction, tests
- [state-management.md](../../apps/web/orbit/docs/state-management.md): server state in TanStack Query, client state in zustand, never both. The session is a query; there is no auth store.
- [calling-the-api.md](../../apps/web/orbit/docs/calling-the-api.md): same-origin `/api`, cookie auth, one refresh at a time on 401, services return `queryOptions`/`mutationOptions`, every response parsed by a contract schema, RFC 9457 errors keyed by `type`
- [styling.md](../../apps/web/orbit/docs/styling.md): shadcn components from `@nauilabs/ui` first, Tailwind v4 classes for all styling, CSS only in `apps/web/orbit/src/styles.css` and `packages/ui/src/styles/globals.css`
- [terminology.md](../../apps/web/orbit/docs/terminology.md): user-facing words (Field, Signal, Echo, Ripple, Resonate, Drift); code keeps generic names

Non-negotiable:
- Components never call axios. Services never export hooks.
- No token is ever read, stored or persisted in JavaScript.
- Server data is never copied into zustand or `useState`.
- No `.css` files, CSS modules or `style={{}}` in app code. Style with Tailwind classes on shadcn components.
