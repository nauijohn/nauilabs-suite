# First Light

First Light is a fictional lever-espresso-machine landing page. Pick a grind, pull the lever and take the glass; the shot brings up the sun. The extraction model is based on published espresso research, simplified for this interactive portfolio demo. Reservations run entirely in the browser.

## Run locally

From the workspace root:

```sh
bun install --frozen-lockfile
bun nx dev @nauilabs/first-light
```

Development runs at [localhost:4208](http://localhost:4208). For a production preview:

```sh
bun nx build @nauilabs/first-light
bun nx preview @nauilabs/first-light
```

The preview runs at [localhost:4308](http://localhost:4308). Both ports are strict.

## Verify

```sh
bun nx run-many -t lint test build typecheck -p @nauilabs/first-light
```

If Nx reports a pre-existing TypeScript sync discrepancy in another project, append `--skipSync` to run First Light's targets.

## Change the product

The shot model and pour state live in `src/lib/shot.ts` and `src/lib/pour.ts`. Camera positions are in `src/stage/camera.ts`; the machine and lighting are in `src/stage/machine.tsx`. Recipe cards are in `src/components/mornings.tsx`.

To rename the product, update `src/components/site-header.tsx`, `src/components/reserve.tsx`, `index.html` and `public/favicon.svg`. To change the price, update `src/components/reserve.tsx`. The Nx package name can stay the same.

See [CREDITS.md](CREDITS.md) for model, lighting, sound and font sources and licences.
