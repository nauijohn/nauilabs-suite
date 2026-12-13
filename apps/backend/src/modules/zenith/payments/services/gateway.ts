import { Clock, Context, Effect, Layer } from "effect"
import { PaymentDeclined, type DeclineReason } from "../../bookings/contracts/errors.ts"
import { TEST_CARDS, type TestCard } from "../../bookings/contracts/requests.ts"

/** A charge that went through: what the provider calls it, and what may be shown of the card. */
export interface Charge {
  readonly ref: string
  readonly brand: string
  readonly last4: string
}

/** What may be kept of a card: never the number. */
export const cardSummary = (card: TestCard): { readonly brand: string; readonly last4: string } => ({
  brand: card.number.startsWith("4") ? "visa" : card.number.startsWith("5") ? "mastercard" : "card",
  last4: card.number.slice(-4),
})

/**
 * The payment provider, as far as bookings need to know: take money, give
 * money back. Bookings never learns which provider is behind it.
 *
 * Only the sandbox exists. To add a real provider, add a layer beside
 * `layerSandbox` and change the `card` in the pay body to the provider's
 * payment-method id (its own form makes one, so card numbers never reach
 * this API).
 */
export class PaymentGateway extends Context.Service<
  PaymentGateway,
  {
    /** Stored on each payment row, so it's clear later who took the money. */
    readonly provider: string
    readonly charge: (input: {
      readonly amountCents: number
      readonly currency: string
      readonly card: TestCard
    }) => Effect.Effect<Charge, PaymentDeclined>
    /** Returns `amountCents` of an earlier charge. */
    readonly refund: (input: { readonly ref: string; readonly amountCents: number }) => Effect.Effect<void>
  }
>()("zenith/PaymentGateway") {
  /**
   * No money moves. The published test numbers decide the outcome, and any
   * other number is refused, so a real card can never look as if it paid.
   */
  static readonly layerSandbox = Layer.succeed(
    PaymentGateway,
    PaymentGateway.of({
      provider: "sandbox",
      charge: Effect.fn("PaymentGateway.sandbox.charge")(function* ({ card }) {
        const now = new Date(yield* Clock.currentTimeMillis)
        const decline = (reason: DeclineReason) => new PaymentDeclined({ reason })
        // A card is good to the end of the month printed on it.
        const expired =
          card.expYear < now.getUTCFullYear() || (card.expYear === now.getUTCFullYear() && card.expMonth < now.getUTCMonth() + 1)

        if (card.number === TEST_CARDS.declined) return yield* decline("card-declined")
        if (card.number === TEST_CARDS.insufficientFunds) return yield* decline("insufficient-funds")
        if (card.number !== TEST_CARDS.succeeds) return yield* decline("not-a-test-card")
        if (expired) return yield* decline("expired-card")
        return { ref: `sbx_${crypto.randomUUID()}`, ...cardSummary(card) }
      }),
      refund: () => Effect.void,
    }),
  )
}
