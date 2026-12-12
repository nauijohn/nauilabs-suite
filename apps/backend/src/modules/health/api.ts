import { HttpApi } from "effect/http-api"
import { HealthGroup } from "./routes.ts"

/** Infra endpoint: mounted at the root (/health), outside /api. */
export class HealthApi extends HttpApi.make("health").add(HealthGroup) {}
