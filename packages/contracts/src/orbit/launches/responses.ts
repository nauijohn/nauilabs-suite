import { Schema } from "effect"

/** A launch, or an echo (a launch with a parent). */
export interface Launch {
  readonly id: string
  readonly planetId: string
  readonly parentId: string | null
  readonly content: string
  readonly resonances: number
  readonly resonatedByMe: boolean
  readonly echoes: number
  readonly topEchoes: ReadonlyArray<Launch>
  readonly echoers: ReadonlyArray<{ readonly handle: string; readonly displayName: string }>
  readonly echoerCount: number
  readonly planet: { readonly handle: string; readonly displayName: string }
  readonly createdAt: string
}

export const Launch = Schema.Struct({
  id: Schema.String,
  planetId: Schema.String,
  /** On an echo, the launch it answers; null on a launch. */
  parentId: Schema.NullOr(Schema.String),
  content: Schema.String,
  /** How many people resonated with it. */
  resonances: Schema.Number,
  /** Whether the person asking resonated with it; always false when signed out. */
  resonatedByMe: Schema.Boolean,
  /** How many echoes it has (deleted ones don't count). */
  echoes: Schema.Number,
  /**
   * Its most-resonated echoes (ties to the oldest), at most 2: the preview
   * shown under it in the Field. Always empty on an echo.
   */
  topEchoes: Schema.Array(Schema.suspend((): Schema.Codec<Launch> => Launch)),
  /** Up to 3 planets who echoed it, each once, the latest to echo first. Always empty on an echo. */
  echoers: Schema.Array(Schema.Struct({ handle: Schema.String, displayName: Schema.String })),
  /** How many different planets echoed it (deleted echoes don't count). */
  echoerCount: Schema.Number,
  /** How the planet that launched it is shown. */
  planet: Schema.Struct({ handle: Schema.String, displayName: Schema.String }),
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
