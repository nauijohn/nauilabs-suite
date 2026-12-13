/**
 * The cancellation policy: how much of a paid booking comes back, given how
 * many whole days are left before check-in. Pure, so it is easy to test and
 * easy to change.
 *
 * TODO(you): this is the one rule in Zenith that is a business decision, not
 * an engineering one. The policy below is a sensible default:
 *   - 7 or more days before check-in: everything back
 *   - 1 to 6 days before: half back
 *   - on the day, or after: nothing
 * Other shapes to consider: always keep the cleaning fee once it is under a
 * week (the host has already booked a cleaner); a sliding scale per day; or a
 * no-questions 24 hours after booking. Change the body and update
 * __tests__/policy.test.ts to match; nothing else needs to move.
 */
export const refundCents = ({ totalCents, daysUntilCheckIn }: { readonly totalCents: number; readonly daysUntilCheckIn: number }): number => {
  if (daysUntilCheckIn >= 7) return totalCents
  if (daysUntilCheckIn >= 1) return Math.floor(totalCents / 2)
  return 0
}
