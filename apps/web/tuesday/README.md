# Tuesday Moving Co.

Tuesday is a fictional moving-company landing page. Pack a cutaway truck, change the trip and see the quote and moving-day schedule update. Demo booking runs entirely in the browser.

## Run locally

From the workspace root:

```sh
bun install --frozen-lockfile
bun nx dev @nauilabs/tuesday
```

Development runs at [localhost:4207](http://localhost:4207). For a production preview:

```sh
bun nx build @nauilabs/tuesday
bun nx preview @nauilabs/tuesday
```

The preview runs at [localhost:4307](http://localhost:4307). Both ports are strict.

## Verify

```sh
bun nx run-many -t lint test build typecheck -p @nauilabs/tuesday
```

If Nx reports a pre-existing TypeScript sync discrepancy in another project, append `--skipSync` to run Tuesday's targets.

## Rebuild the furniture

From `apps/web/tuesday`, run `bun run art`. The script reads the checked-in Kenney models and writes `src/art/items.generated.json`. Item dimensions live in `src/lib/items.ts` and the material palette lives in `src/styles.css` and `src/components/item-art.tsx`. See [CREDITS.md](CREDITS.md) for asset sources and licenses.

## Rename the company

Update `BRAND` and `REFERENCE_PREFIX` in `src/lib/brand.ts`, the static page title in `index.html` and the initial on the favicon. The Nx package name can stay the same.
