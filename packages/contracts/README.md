# @nauilabs/contracts

The API's shapes, shared by `apps/backend` and the web apps, so nothing is written twice.

- **What's in it:** request bodies, response shapes and RFC 9457 problem errors, as Effect Schemas.
- **Safe in the browser:** it imports only `effect`. Server-only code (handlers, services, database) stays in the backend.
- **Layout:** folders mirror the API: `platform/auth/{requests,errors}.ts`, `platform/users/user.ts`, and later `tangent/<resource>/…`.

```ts
import { UserResponse } from "@nauilabs/contracts/platform/users/user"
```
