import { Effect, Layer, Option, Redacted } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../api.ts"
import { Users, toPublicUser } from "../users/users.ts"
import { issueTokens } from "./cookie.ts"
import { Password } from "./password.ts"
import { Unauthorized } from "./schema.ts"
import { CurrentUser } from "./security.ts"

const AuthLive = HttpApiBuilder.group(Api, "platformAuth", (handlers) =>
  Effect.gen(function* () {
    const users = yield* Users
    const password = yield* Password
    return handlers.handle("signup", ({ payload }) =>
      Effect.gen(function* () {
        const passwordHash = yield* password.hash(Redacted.make(payload.password))
        const user = yield* users.create({ email: payload.email, passwordHash })
        yield* issueTokens(user.id)
        return toPublicUser(user)
      }),
    )
  }),
)

const SessionLive = HttpApiBuilder.group(Api, "platformSession", (handlers) =>
  Effect.gen(function* () {
    const users = yield* Users
    return handlers.handle("me", () =>
      Effect.gen(function* () {
        const { userId } = yield* CurrentUser
        const row = yield* users.findById(userId)
        if (Option.isNone(row)) return yield* new Unauthorized({})
        return toPublicUser(row.value)
      }),
    )
  }),
)

export const PlatformLive = Layer.mergeAll(AuthLive, SessionLive)
