# Constellation

A board of lists and cards that several people work on at the same time. Move a card and everyone else on the board sees it move, along with who is there, where their pointers are, and which card each person is holding.

It follows Orbit's layout and rules; see `apps/web/orbit/docs/` for those.

## Run it

```sh
bun nx serve @nauilabs/backend        # the API, on :3000
bun nx dev @nauilabs/constellation    # the app, on :4202
```

The app proxies `/api` (HTTP and WebSocket) to `http://localhost:3000`. Set `CONSTELLATION_API_URL` to point it at a backend on another port. The backend keeps Constellation's data in its own database, `CONSTELLATION_DATABASE_URL` (default `file:data/constellation.sqlite`).

To try it alone: make a board, copy its invite link, and open the link in a private window with a second account.

## How the live part works

**Every change is an ordinary HTTP request.** The WebSocket only carries news from the server to the people watching.

1. A change (`POST /boards/:id/cards`, `…/cards/:id/move`, and so on) runs on the server one at a time, in a transaction. It adds one to the board's counter, `seq`.
2. The server answers with a `BoardEvent`: `{ boardId, seq, by, at, change }`. It sends the same event to every socket open on that board (`GET /boards/:id/live`).
3. An event carries the whole new state of what changed (the card as it is now, not "title changed to X"), so applying one twice does no harm.
4. A client applies an event only when its `seq` is the next one. A lower number is one it already has (its own change comes back twice: as the answer and over the socket). A higher number means one was missed, and the client loads the board again.

Presence (who is here, pointers, who holds which card) is never stored. It goes over the socket, lives in the server's memory, and is forgotten when a socket closes.

When the socket drops, the client waits (half a second, then 1s, 2s, 4s… up to 15s, with some randomness), loads the board again over HTTP, and reconnects. The HTTP load also renews the session if it has run out; the socket can't do that for itself.

### Two people, one card

- **Moving** a card: the last move wins. Nobody loses work by it.
- **Editing** a card's text: the first save wins. A save says which version it started from; if the card has changed since, the server refuses it (409 `card-changed`) and sends the card as it is now. The dialog then shows the other person's text and offers "Save mine over theirs" or "Use theirs". Only the fields you changed are sent, so saving over keeps whatever of theirs you didn't touch.

The rule itself is one small function, `resolveEdit` in `apps/backend/src/modules/constellation/boards/services/conflicts.ts`, with its own tests beside it.

### Dragging

While a card is dragged, the columns are drawn from a temporary order held in React state and updated on every drag-over (`move` from `@dnd-kit/helpers`). On drop, the place the card ended up is sent as "list X, above card Y"; the server works out the position number. The board moves the card at once with a guessed position, and the server's event replaces the guess. If the request fails, the board is loaded again and a notice says so.

### Limits to know about

- The list of open sockets is in the memory of one server process. Two backend processes would not see each other's changes; that needs a shared channel (Redis pub/sub, or Postgres `LISTEN`/`NOTIFY`) behind `BoardHub`.
- Anyone signed in who has a board's invite link can join it and edit. There are no roles beyond the owner, who alone can rename or delete the board.
- A board holds at most 20 lists, 500 cards and 50 people.

## Where things are

- `src/routes/`: thin route files. `_app` needs an account; `/join/$code` is where an invite link lands.
- `src/services/boards.service.ts`: every request to `/api/constellation/v1`, parsed by the contract schemas in `packages/contracts/src/constellation/`.
- `src/lib/board.ts`: applying events, ordering, the guesses made before the server answers. No React; tested on its own.
- `src/features/board/lib/live.ts`: the socket, with reconnecting. `presence.ts`: who is here, as a reducer over the server's messages.
- `src/features/board/hooks/useLiveBoard.ts`: ties the three together for one open board. The board itself lives in the TanStack Query cache; presence lives in a small zustand store, so a moving pointer redraws only the pointers.
- `src/features/board/components/`: the board, its columns and cards, the card dialog, the pointers.

Backend: `apps/backend/src/modules/constellation/` (`boards/` for the HTTP API, `live/` for the socket and the hub).
