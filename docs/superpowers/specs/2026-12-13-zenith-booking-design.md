# Zenith: dark-sky stays you can book

Date: 2026-12-13. The owner picked the theme and scope in conversation and
said "do it", so this records the calls made rather than waiting on approval.
Everything marked *(my call)* was decided by the builder, not the owner.

## Intent

A second portfolio app in the suite: a booking site in the same genre as the
big home-rental sites, with one complete flow a reviewer can click through.
People browse available stays, pick dates, pay, and get a confirmed booking
they can later cancel. The theme is stays chosen for stargazing: cabins, domes
and campsites under dark skies.

## Goals

1. **Browse** stays, filtered by place, dates and guest count. A stay taken
   for the chosen dates is not shown.
2. **Stay page** with a calendar that greys out taken nights and shows the
   moon's phase on each night, since a dark moon is the point of the trip.
3. **Book and pay**: a price breakdown, then a payment step, then a
   confirmation.
4. **My trips**: upcoming, past and cancelled bookings, with cancel and refund.
5. **One account across the suite**: Zenith uses the platform's sign-in, the
   same one Orbit uses.

## Non-goals

- Hosting. Nobody lists a stay; the catalogue is seeded.
- Reviews, messaging, wishlists, a map view.
- A real payment provider. The owner has no Stripe account yet.
- Time zones. Dates are calendar dates and "today" is the UTC date *(my call)*.

## Anti-goals

- Two people holding the same night, under any timing.
- A booking marked paid when the payment did not succeed, or the reverse.
- A card form that accepts a real card number and appears to charge it.

## Approaches

**Preventing double bookings**

- **One row per booked night, with a unique key on (stay, night) (chosen).**
  Booking inserts its nights in one transaction; a clash is a unique-key
  violation, which the database decides, not application code. Works the same
  on SQLite and Postgres, and reading a stay's taken nights is one query.
- Check for overlapping bookings, then insert: rejected. Two requests can both
  pass the check before either inserts.
- A Postgres range exclusion constraint: the best tool on Postgres, but the
  suite runs on SQLite today.

**Dates while someone is paying**

- **Hold the nights for 15 minutes when checkout starts (chosen).** The
  booking is `pending` and owns its nights until it is paid or the hold runs
  out. Nobody pays for nights that were taken while they typed a card number.
- Take the nights only on successful payment: rejected, it needs a refund
  whenever two people pay for the same dates.
- Expired holds are released lazily, at the start of every read or write that
  cares about availability, so there is no background job *(my call)*.

**Payment without a provider account**

- **A `PaymentGateway` service with a sandbox implementation (chosen).** The
  rest of the code only knows `charge` and `refund`. The sandbox accepts the
  well-known test card numbers and declines the documented failing ones; any
  other number is refused, so a real card can never look accepted. It keeps
  the brand and last four digits, never the number.
- A fake "Pay" button with no gateway: rejected, nothing to replace later.
- Writing the Stripe implementation now: rejected, it cannot be tested
  without an account. When there is one, the payment body changes from a test
  card to a provider payment-method id, and `PaymentGateway.layerStripe` is
  added beside the sandbox layer.

**Photos**

- **Each stay is drawn, not photographed (chosen, my call).** A night scene
  generated from the stay's own data: darker skies get more stars and a Milky
  Way band, the terrain sets the horizon, the kind of stay sets the shelter.
  No stock photos to license or hotlink, and every stay looks different.
- Hotlinked stock photos: rejected, links rot and licences vary.

## Design

### Where it lives

```text
packages/contracts/src/zenith/{stays,bookings}/   requests, responses, errors
apps/backend/src/modules/zenith/                  api.ts, db.ts, stays/, bookings/, payments/
apps/backend/src/migrations/zenith/sqlite/        schema and the seeded catalogue
apps/web/zenith/                                  the web app, port 4201
```

Zenith has its own database (`ZENITH_DATABASE_URL`, default
`file:data/zenith.sqlite`) under its own `ZenithSql` tag, the same way Orbit
does. Routes are under `/api/zenith/v1`.

### Data

- `stays`: the catalogue. Money is integer cents in one currency (AUD).
  `bortle` is the 1 to 9 sky-darkness scale, 1 being darkest.
- `bookings`: who, which stay, check-in and check-out, guests, the prices as
  they were when booked, `status` (`pending`, `confirmed`, `cancelled`,
  `expired`), when the hold ends, and what was refunded.
- `booked_nights`: unique on `(stay_id, night)`, pointing at the booking
  that owns the night. Deleted when a booking is cancelled or its hold ends.
- `payments`: one row per attempt, declined ones included, with the provider's
  reference, the outcome, brand and last four digits.

### Rules

- Check-in is today or later; 1 to 28 nights; check-out at most 365 days out.
- Total = nights × nightly rate + cleaning fee, computed by the server.
- Only the person who made a booking can see, pay for or cancel it. Someone
  else's booking answers 404, not 403.
- Paying needs a `pending` booking whose hold has not run out. A declined card
  leaves the booking pending, so the guest can try another card.
- Cancelling a pending booking releases its nights. Cancelling a confirmed one
  refunds by the cancellation policy and releases its nights. A stay that has
  started cannot be cancelled.
- **Cancellation policy** *(my call, and the owner's to change)*: full refund
  7 or more days before check-in, half from 6 days to 1 day before, nothing on
  the day. It is one pure function, `refundCents`.

### API

| Route | Who | Does |
| --- | --- | --- |
| `GET /stays?q&checkIn&checkOut&guests` | anyone | The catalogue, filtered |
| `GET /stays/:slug` | anyone | One stay |
| `GET /stays/:slug/booked-nights` | anyone | Taken nights from today on |
| `POST /bookings` | signed in | Holds the nights, answers a pending booking |
| `GET /bookings`, `GET /bookings/:id` | signed in | Your bookings |
| `POST /bookings/:id/pay` | signed in | Charges the card, confirms |
| `POST /bookings/:id/cancel` | signed in | Cancels, refunds |

### Web

Browsing is public; checkout and trips need an account. Reserving while signed
out goes to sign-in and comes back to the same stay and dates.

```text
/                     browse and search
/stays/$slug          the stay, its calendar and the booking panel
/checkout/$bookingId  price summary, hold countdown, card form
/trips                your bookings
/trips/$bookingId     confirmation, receipt, cancel
/sign-in, /sign-up    the platform's accounts
```

The app follows Orbit's layout and rules: routes are thin, features hold the
UI, pure logic sits in `lib/` with tests, services wrap TanStack Query, and
styling is shadcn components plus Tailwind with tokens in one theme file.
The look is its own: a night-sky ground with one warm accent.

## Left to the builder

- Copy, layout and the exact palette.
- Zenith copies Orbit's small API client and auth service rather than moving
  them into a shared package; sharing them is a later refactor of both apps.
- No end-to-end tests yet, matching CI, which does not run them.
