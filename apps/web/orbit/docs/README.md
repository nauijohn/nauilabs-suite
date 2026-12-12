# apps/web/orbit docs

These are the rules for building Orbit's web app, and for any later web app in `apps/web/`. Read them before you add a page, a piece of state or an API call. They are written for people and for agents, and code review checks against them.

| Doc                                          | Covers                                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [architecture.md](./architecture.md)         | Where code goes: routes, features, components, services, store, apis. Import direction, tests. |
| [state-management.md](./state-management.md) | Server state belongs to TanStack Query and client state belongs to zustand, never both.        |
| [calling-the-api.md](./calling-the-api.md)   | The axios instances, cookie auth and refresh-on-401, services, errors, and response parsing.   |
| [styling.md](./styling.md)                   | shadcn components first; Tailwind v4 classes only; CSS only in the two global theme files.     |
| [terminology.md](./terminology.md)           | Orbit's words for what people see: Field, Signal, Echo, Ripple, Resonate, Drift.              |

These rules come from the agentphone admin console and have been adapted to this suite's backend. The biggest difference is that **both auth tokens are httpOnly cookies**: the browser holds them, JavaScript never sees them, and no token lives in a store.
