# Fieldnotes

Fieldnotes is a travel portfolio and personal journal. The library starts with three sample trips and eight photos, with source links in the app’s Photo credits page.

Run the development app from the workspace root.

```sh
bun nx serve @nauilabs/travel-journal --skipSync
```

The app runs at <http://localhost:4205>. To serve a build, run `bun nx build @nauilabs/travel-journal --skipSync` followed by `bun nx preview @nauilabs/travel-journal --skipSync` and open <http://localhost:4305>. Both Nx servers provide the album API.

Trip drafts are stored in the current browser and origin using IndexedDB. Save after editing trip details, importing photos, or changing their order. Preview and Publish also save the draft. The first photo becomes the cover. Imports are converted to JPEG and limited to 30 photos per trip, with a 30 MB input limit per photo.

Publish creates a read-only snapshot of the current story and photos. Later draft edits are included when you publish a new link. The recipient’s browser must be able to reach the same server. A localhost link works in other browsers on the same machine. Snapshots survive restarts as long as the server retains the app’s ignored `.travel-data` directory, or the directory set by `FIELDNOTES_DATA_DIR`. Serving the built files alone omits the album API. The local preview has no account system, revocation, or public hosting.

The commands skip workspace sync because the existing Forge project has stale TypeScript references.
