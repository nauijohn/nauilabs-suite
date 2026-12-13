# Zenith

Stays under dark skies: a booking app. A guest browses the stays, picks dates by the moon, holds the nights, pays, and sees the booking under their trips.

It follows Orbit's layout and rules; see `apps/web/orbit/docs/` for those. The design is in `docs/superpowers/specs/2026-12-13-zenith-booking-design.md`.

## Run it

```sh
bun nx serve @nauilabs/backend   # the API, on :3000
bun nx dev @nauilabs/zenith      # the app, on :4201
```

The app proxies `/api` to `http://localhost:3000`. Set `ZENITH_API_URL` to point it at a backend on another port.

## Payments

No real payment is taken. The backend's `PaymentGateway` has one provider, a sandbox that accepts only test cards:

| Card number           | Result             |
| --------------------- | ------------------ |
| `4242 4242 4242 4242` | Succeeds           |
| `4000 0000 0000 0002` | Declined           |
| `4000 0000 0000 9995` | Insufficient funds |

Any future expiry and any security code work. A real provider would be a second layer for `PaymentGateway` in `apps/backend/src/modules/zenith/payments/services/gateway.ts`.

## Where things are

- `src/routes/`: thin route files. `_site` has the top bar; `_site/_authenticated` needs an account.
- `src/features/{stays,checkout,trips,auth,shell}/`: components, and pure logic with tests in `lib/`.
- `src/components/`, `src/lib/`, `src/services/`: shared between features.
