# Orbit shell: tab navbar, composer island, right-edge panel

Date: 2026-12-13. Approved by the owner in conversation ("go ahead").

## Intent

Orbit is being built as a social platform. The owner finds the left sidebar
wrong for it and wants the Field to feel lighter: navigation as tabs along the
top, the composer out of the way until wanted, and the side panel at the
window's right edge. The glass look stays.

## Goals

1. **Top navbar with tabs** in place of the left sidebar, on tablets and up.
2. **Composer island**: a glass pill reading "What's on your mind?" that
   expands into the full composer when hovered and collapses when the cursor
   leaves.
3. **The composer's text box grows with its text.** No drag handle.
4. **The side panel sits at the far right of the window.**

## Non-goals

- New destinations. Activity, Messages and Communities stay "soon".
- Changing the phone bottom bar, which is already tab style.
- The 3D map (its own design).

## Anti-goals

- Text that disappears: the island must never collapse while it holds a draft,
  has focus, is sending, or shows an error.
- A feed that jumps every time the cursor crosses the island.

## Approaches

- **Tabs as links in a floating glass bar (chosen).** Real links with
  `aria-current`, styled as tabs. Navigation is between pages, so the ARIA
  `tablist` pattern (which is for panels on one page) would be wrong.
- shadcn `Tabs` with router wiring: rejected, it implies in-page panels.
- Keeping the sidebar but folded to icons by default: rejected by the owner.

For the island: one form that is always mounted and changes shape (chosen),
against a pill button that mounts a separate composer. One form keeps the text
box's id stable, so the phone bar's Launch button can still send focus to it,
and the pill's words are simply the text box's placeholder.

## Design

**Navbar** (`features/shell/components/TopBar.tsx`). A floating glass bar:
Orbit mark (a link to the Field) on the left; on tablets and up, the tabs in
the middle and the account menu (monogram and name) on the right. On phones it
shows only the mark and the account monogram, and the bottom bar carries the
destinations. The current tab has a brighter tint and a bronze line beneath
it. Unbuilt destinations are disabled and say "soon". The sidebar's Launch
button is dropped; the island is always on screen. `AppSidebar` is deleted.

**Island** (`LaunchComposer`). Open when any of: the cursor is over it, focus
is inside it, the draft is not empty, a send is in flight, an error is shown.

- Hover only: it expands over the feed, so the feed does not move.
- Engaged (anything but hover): it takes its place in the page and the feed
  moves down, so a draft never sits on top of the first launch.
- Closing waits a moment, so a cursor passing over does not make it flicker.
- Collapsed it is a pill. `styling.md` says "no pills"; this is the one
  exception besides avatars, at the owner's request, and the doc says so.

**Growing text box** (`components/GrowingTextarea.tsx`). A hidden copy of the
text shares a grid cell with the text box and sets the cell's height, so it
works in every browser with no script and no inline style. It grows to about
ten lines and then scrolls. Used by the launch composer and the echo
composer, which had the same drag handle.

**Panel.** The Field's grid spans the window. The feed is centred in the
space left of the panel, at its current reading width; the panel is the last
column, against the right edge.

## Left to the builder

Exact sizes, easing and durations. Reduced motion: no transitions.
