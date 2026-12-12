import { Config, Context, Effect, Layer } from "effect"

/** Runtime settings for the platform, read once from the environment. */
export class AppConfig extends Context.Service<
  AppConfig,
  {
    /** `Secure` flag on auth cookies. Off for plain-http localhost. */
    readonly cookieSecure: boolean
    /** Origin of the web app, used to build links in emails. */
    readonly appBaseUrl: string
    /** Honour X-Forwarded-For (only behind a trusted reverse proxy). */
    readonly trustProxy: boolean
  }
>()("platform/AppConfig") {
  static readonly layer = Layer.effect(
    AppConfig,
    Effect.gen(function* () {
      return AppConfig.of({
        cookieSecure: yield* Config.Boolean("COOKIE_SECURE").pipe(Config.withDefault(false)),
        appBaseUrl: yield* Config.String("APP_BASE_URL").pipe(Config.withDefault("http://localhost:4200")),
        trustProxy: yield* Config.Boolean("TRUST_PROXY").pipe(Config.withDefault(false)),
      })
    }).pipe(Effect.orDie),
  )

  static readonly layerTest = (overrides: Partial<AppConfig["Service"]> = {}) =>
    Layer.succeed(AppConfig, AppConfig.of({ cookieSecure: false, appBaseUrl: "http://app.test", trustProxy: false, ...overrides }))
}
