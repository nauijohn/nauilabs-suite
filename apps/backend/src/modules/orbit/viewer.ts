import { Context, Effect, Layer, Option, Redacted } from "effect"
import { HttpServerResponse } from "effect/http"
import { HttpApiMiddleware } from "effect/http-api"
import { accessCookie } from "../../platform/auth/security.ts"
import { AccessTokens } from "../../platform/auth/services/jwt.ts"

/** Who is reading, if anyone. Public Orbit routes use it to answer "did I resonate with this?". */
export class Viewer extends Context.Service<Viewer, { readonly userId: Option.Option<string> }>()("orbit/Viewer") {}

/**
 * Like `Authentication`, but never refuses: a missing, invalid or expired
 * access cookie just means a signed-out reader. A missing cookie arrives as an
 * empty credential.
 *
 * A cookie that was sent but rejected is flagged with `X-Access-Expired: 1`.
 * The read still answers 200 as a visitor, but the web client sees the flag,
 * refreshes the session once and reads again. Without it, a signed-in reader
 * whose access token lapsed (15 minutes) would see every resonance vanish,
 * because a public read never answers 401.
 */
export const ACCESS_EXPIRED_HEADER = "x-access-expired"

export class OptionalAuthentication extends HttpApiMiddleware.Service<OptionalAuthentication, { provides: Viewer }>()(
  "orbit/OptionalAuthentication",
  { security: { access: accessCookie } },
) {}

export const ViewerLive = Layer.effect(
  OptionalAuthentication,
  Effect.gen(function* () {
    const tokens = yield* AccessTokens
    return OptionalAuthentication.of({
      access: Effect.fn(function* (httpEffect, { credential }) {
        const raw = Redacted.value(credential)
        const userId =
          raw === ""
            ? Option.none<string>()
            : yield* tokens.verify(raw).pipe(
                Effect.map(({ userId }) => Option.some(userId)),
                Effect.catch(() => Effect.succeed(Option.none<string>())),
              )
        const response = yield* Effect.provideService(httpEffect, Viewer, { userId })
        const rejected = raw !== "" && Option.isNone(userId)
        return rejected ? HttpServerResponse.setHeader(response, ACCESS_EXPIRED_HEADER, "1") : response
      }),
    })
  }),
)
