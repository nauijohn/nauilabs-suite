# Styling

The two rules: **build from shadcn components**, and **style with Tailwind v4 classes**. No other CSS.

## 1. shadcn first

Every interactive element and every structured piece of UI is a shadcn component from `@nauilabs/ui`, in this order of preference:

1. **An existing primitive in `@nauilabs/ui`:** `Button`, `Input`, `Field` (`FieldGroup`, `FieldLabel`, `FieldDescription`, `FieldError`), `Checkbox`, `Alert`, `Card`, `Separator`, `Spinner`, `Avatar`, `Dialog`, and so on. See `packages/ui/src/components/`.
2. **An existing composite** in `src/components/` (shared) or `features/<domain>/components/`.
3. **A new shadcn primitive:** `bunx --no-install shadcn add <component>` from `apps/web/orbit`. `components.json` puts it in `packages/ui`. Review the diff, because `packages/ui` is shared by every web app.
4. **A new composite** built from the above.

Plain elements (`div`, `main`, `section`, `ol`) are for layout and semantics only: grids, flex rows, spacing, and lists. Don't hand-roll a button, an input or an alert.

## 2. Tailwind v4 for all styling

- Style with utility classes in `className`. Combine conditional classes with `cn` from `@nauilabs/ui/lib/utils`.
- **No `.css` files, CSS modules, `style={{}}` props or CSS-in-JS** in app code.
- Use the theme's tokens, never raw colours: `bg-background`, `text-muted-foreground`, `border-border`, `text-bronze`, `bg-orbit-surface`, `font-display`, `font-mono`. If a value is needed often and has no token, add the token (rule 3), not an arbitrary value.
- Change a shadcn component's look per use with `className`, or for the whole app by changing its tokens (rule 3). Don't fork the component to restyle it.

## 3. The only CSS files

| File | What goes in it |
| --- | --- |
| `apps/web/orbit/src/styles.css` | Orbit's theme: the shadcn tokens (light `:root`, dark `.dark`), Orbit's own tokens exposed through `@theme` (`--color-bronze`, `--font-display`, …), and global base styles (`body`, headings). |
| `packages/ui/src/styles/globals.css` | The shared shadcn setup for every web app: Tailwind imports, `@source`, the `@theme inline` token map, and base styles. Changes here affect every app. |

Nothing else. A component never needs its own stylesheet.

## Orbit's design rules, as Tailwind

From the design direction (OpenDesign, "espresso" v1.2):

- **Dark by default** (`<html class="dark">`). Every token has a tuned light value too.
- **No pills:** radii come from `--radius: 0.375rem` (`rounded-md`, `rounded-lg`). Only avatars and one status dot use `rounded-full`. The one exception is the launch composer's island on the Field, which rests as a pill (`rounded-3xl` at its collapsed height) and opens into a `rounded-xl` card.
- **Fonts:** headings use Google Sans (`font-display`, already applied to `h1`–`h4`), the interface uses Roboto (`font-sans`, the default), and timestamps, counts and handles use JetBrains Mono (`font-mono`).
- **Colour:** monochrome with a warm undertone. Bronze (`text-bronze`) is the only colour accent, and is reserved for the orbit motif. No blue anywhere.
- **Signals:** nothing is signalled by colour alone. Pair a colour with a word or an icon.
- **Motion:** transitions only. Respect `motion-reduce:` variants.
