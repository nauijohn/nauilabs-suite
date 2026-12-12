# Orbit terminology

Orbit by NauiLabs names its things after one image: waves moving through a
gravitational field. Use these words in everything people see: labels,
buttons, counts, empty states, notifications, emails.

Code, API routes and database tables keep the generic names (`posts`,
`replies`, `likes`, `follows`, `messages`), so the wording can change without
touching contracts.

## Content

| Generic              | Orbit term    | Verb / action           | In use                                   | Status  |
| -------------------- | ------------- | ----------------------- | ---------------------------------------- | ------- |
| Home feed            | **Field**     |                         | "Field", "3 new signals in your Field"   | Built   |
| Post                 | **Signal**    | Send a signal           | "Imani sent a signal"                    | Built   |
| Like                 | **Resonate**  | Resonate                | "31 resonances"                          | Built   |
| Comment              | **Echo**      | Echo                    | "Echo this signal", "12 echoes"          | Planned |
| Reply (to a comment) | **Ripple**    | Ripple                  | "an echo with 4 ripples"                 | Planned |
| Branch (side topic)  | **Drift**     | Drift                   | "Priya drifted this conversation"        | Planned |
| Share / repost       | **Amplify**   | Amplify                 | "Amplified by June"                      | Planned |

A signal goes out, an echo answers it, a ripple answers the echo: each layer
is a smaller wave than the one before. A drift is a conversation that moves
somewhere else and gets its own space (this replaced Tangent's "tangent").

## People

| Generic                  | Orbit term       | In use                                | Status   |
| ------------------------ | ---------------- | ------------------------------------- | -------- |
| Follower (follows you)   | **Satellite**    | "Imani has 120 satellites"            | Proposed |
| Following (you follow)   | **Orbiting**     | "You're orbiting 48 people"           | Proposed |
| Mutual follow            | **Binary**       | "You and Dov are a binary"            | Proposed |
| Follow / unfollow        | **Orbit** / **Leave orbit** | button labels              | Proposed |

The model is one-way following (no friend requests); mutual follows are
named, not approved.

## Messages

| Generic        | Orbit term | In use                                  | Status   |
| -------------- | ---------- | --------------------------------------- | -------- |
| Direct message | **Beam**   | "Beam Imani", "3 new beams", inbox "Beams" | Proposed |

A signal is broadcast to the Field; a beam is aimed at one person.

## Not used

- **Tangent**, **Derivatives**, **Derive**, **Integrate**: the old Tangent vocabulary.
- **Orbit** for a post or a feed: it's the product name. As a verb it means follow.
- Celestial-body names for content (planet, moon, comet): charming, but "reply to this moon" doesn't survive daily use.
