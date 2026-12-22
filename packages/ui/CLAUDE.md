# @quiver/ui — notes for Claude

The design system every app's pages wear: the tokens, the Tailwind theme, the base reset, the
primitives and the motion core. quiver's root `CLAUDE.md` holds too; these rules hold for every
app's UI, wherever it sits.

## Layout

```
src/styles/   tokens.css (the one place a token is set), tailwind.css (the theme; `@source '..'` scans
              the package), base.css (the reset and the few helpers)
src/*.tsx     the primitives; cn.ts, zoom.ts, motion.ts, tooltip.tsx
src/check.ts  the design rules a reading of the sources can hold, for every app's tests (Node only)
test/         the rules over the package's own sources, and its tokens against its theme and motion
```

## Using it

- Imports name the file: `@quiver/ui/Button.tsx`, `@quiver/ui/styles/tokens.css` (the package
  exports `./*` as `src/*`). Inside the package, imports are relative.
- An app's `src/ui/styles/tailwind.css` imports `@quiver/ui/styles/tailwind.css` and adds an
  `@source` for each of its own page folders. A page entry imports, in this order, the app's
  `tailwind.css`, `@quiver/ui/styles/tokens.css`, `@quiver/ui/styles/base.css`, then the app's own
  `app.css` if it has one: from JS, never `@import`ed into one entry (Tailwind then lowers the
  tokens' `color-mix()`).
- A change here changes every app: run every app's `bun run test` (the root's does), and for a
  look that changed, `app:smoke` in the desktop apps. What only one app draws stays in that app;
  it moves here when a second app needs it, never copied.
- Each app's design test (lens: `test/tokens.test.ts`; floorplan, sprig: `test/design.test.ts`)
  runs `check.ts` over its page folders: `readDesign`, then `designFailures`, `undrawnParts`,
  `nativeTitles` and `missingCss` (against its bundled pages), and lists its own stylesheets. A
  new rule goes in `check.ts`, so every app keeps it.
- Less motion asked for: `base.css` stops every animation and transition but `.spin`, `.pulse`,
  `.pending` and `.keep-motion`. An app marks its own exceptions (a flash, a progress line) with
  `keep-motion`: its own sheet can't take one back from that rule.

## Design (all apps)

- **New UI follows the design system.** Before designing or mocking, read `tokens.css` and the
  primitives, and match the nearest existing component. Look at lens's sandbox (Settings →
  Sandbox in lens's app) first: every primitive in andromeda-italic and github-light. Don't
  invent colors, radii, shapes or tinted boxes; if something is really missing, add a token or
  primitive and say so.
- **Reuse a primitive** for anything clicked, picked, typed into or read as a label. Differ with a
  `className` (merged through `cn`) or a prop, never by copying its look. When nothing fits, ask
  before adding one (what, where else, why none fits). A new primitive gets a section in lens's
  sandbox (`apps/lens/src/ui/sandbox/`, `apps/lens/test/launcher-page.test.ts`).
- The primitives: `Button`, `IconButton`, `Field`, `TextArea`, `Select`, `Menu` (`MenuItem`,
  `MenuSwitch`, `MenuSection`, `MenuPanel`, `openAt` for a right-click), `Segmented`, `Switch`,
  `Stepper`, `Tab` (`flat` for editor tabs; a strip's tabs move by dragging with `tabSort`'s
  `startTabDrag` from `onPointerDown`), `Tag`, `TextLink`, `Disclosure`, `ListRow` / `listRow()`,
  `Chip`, `Choice` / `ChoiceList`, `Tip` / `tipAttrs`, `HoverCard`, `TopBar`, `Brand` (the app's
  `name`), `Swatch`, `ThemeMenu`, `StatusBar`, `Kbd`, `Spinner`, `FileStatus`, `ProgressRing`,
  `CopyCommand`, `Skeleton` / `Pending`, `Modal`, `ErrorBoundary` / `CrashPanel` (the app's name
  as `app`). Helpers in `base.css`: `.dot` (`.pulse` for live), `.eyebrow`, `.caret`, `.spin`,
  `.pending`; a new one only for generated HTML or many readers.
- **Styling is Tailwind v4** utilities in `className`; `clsx` for conditions. A stylesheet is the
  rare case: an app's `app.css` holds what utilities can't say, and its design test lists every
  stylesheet it has.
- **Hooks aren't classes**: tests and code find elements by `data-part`, state is `data-*`. A
  primitive puts its `data-part` before `{...props}`. A `base.css` helper is the exception.
- **Tokens**: components use the semantic tokens (`--bg`, `--surface`, `--text`, `--muted`,
  `--line`, `--accent`, the diff and signal colors), mixed from the code theme's colors, with a
  light set under `data-appearance='light'`. Never raw colors. The scales are closed: type
  `text-2xs`…`text-2xl` + `text-code`; space on a 4px grid (2, 6, 10px aren't on it); radius
  `rounded-xs`…`rounded-full`; control heights `h-control-xs` 22 / `-sm` 26 / `h-control` 30 /
  `-lg` 36; elevation `shadow-1` (card, tooltip), `-2` (menu), `-3` (dialog); layers
  `z-(--z-sticky|float|tip)`. Tints are `--tint*` over transparent (`--tone` + `bg-tone-tint`,
  `border-tone-line`). Small-caps labels are `.eyebrow`.
- **Window size** is `--screen-w` / `--screen-h`, never `vw`/`vh`/`w-screen` (the UI zoom zooms
  those). A screen length set as a style or `scrollTop` goes through `cssPx` (`zoom.ts`).
- **Motion** is short and only for what just changed, never what the page arrives with. Timings
  come from the `--motion*` tokens; CSS where it can (`starting:` for popovers and dialogs),
  otherwise `motion.ts`: ref callbacks `riseIn` / `fadeIn` / `widenIn`, or after the change
  `slideIn`, `growOpen`, `pop`, `flip`, `crossFade`; exits `slideOut`, `growClosed`, `narrowOut`,
  called off by `stay`. An app's own motion builds on `animate`, `leave` and `MOTION` (floorplan's
  dock), in the app.
- **One highlight color**: the theme's accent. Selected is `--selected-bg` / `--selected-ring`; the
  picked option of a switch or segmented control and primary buttons are solid `--accent`. Hover is
  `--hover-bg` (never `--surface-2`) and never replaces a selected look. Green, red and the signal
  colors keep their meaning.
- **Skeletons** only for what isn't there yet; what's on screen stays while it reloads. Waits under
  150 ms show nothing (`animate-[wait-hidden_150ms]`).
- **Tooltips** are the app's own (`tipAttrs`, shown by `tooltip.tsx`; each page calls
  `installTooltips()`), never a native `title` except on frames, and only where a control's look
  doesn't say what it does. An `IconButton`'s label is its tooltip, with its key; `tip={false}`
  when the icon says it (✕, a trash can). A button with words or a menu row that names itself
  gets none; text gets one only when it's cut off (`{ cut: true }`) or the tooltip adds something.
