import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api"
import { HealthStatus } from "./contracts/responses.ts"

/** Routes for /health. Handlers: ./handlers. */
export class HealthGroup extends HttpApiGroup.make("health").add(
  HttpApiEndpoint.get("check", "/health", { success: HealthStatus }),
) {}
