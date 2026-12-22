# @quiver/ui — notes for Claude

The design system every app's pages wear: the tokens, the Tailwind theme, the base reset, the
primitives and the motion core. quiver's root `CLAUDE.md` holds too; these rules hold for every
app's UI, wherever it sits.

## Layout

```
src/styles/   tokens.css (the one place a token is set), tailwind.css (the theme; `@source '..'` scans
              the package), base.css (the reset and the few helpers)
src/*.tsx     the primitives; cn.ts, zoom.ts, motion.ts, tooltip.tsx, clear.ts (Clear saved data's kinds)
src/check.ts  the design rules a reading of the sources can hold, for every app's tests (Node only)
src/bundle.ts bundlePage: a page's one script and stylesheet, safe to inline (Node only)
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
- A change here changes every app: run every app's `bun run test` (the root's does), look at it in
  the sandbox (`bun run sandbox`), and for a look that changed, `app:smoke` in the desktop apps.
  A generic control lives here even while one app uses it (Select, Lightbox, Roll). What draws one
  app's own subject stays in that app (lens's ReviewSkeleton, sprig's Wordmark, floorplan's dock)
  until a second app needs it; then it moves here, never copied.
- Each app's design test (lens: `test/tokens.test.ts`, and `nativeTitles` in `test/rules.test.ts`;
  floorplan, sprig: `test/design.test.ts`) runs `check.ts` over its page folders: `readDesign`, then
  `designFailures`, `undrawnParts`, `nativeTitles` and `missingCss` (against its bundled pages), and
  lists its own stylesheets. A new rule goes in `check.ts`, so every app keeps it.
- Less motion asked for: `base.css` stops every animation and transition but `.spin`, `.pulse`,
  `.pending` and `.keep-motion`. An app marks its own exceptions (a flash, a progress line) with
  `keep-motion`: its own sheet can't take one back from that rule.

## Design (all apps)

- **New UI follows the design system.** Before designing or mocking, read `tokens.css` and the
  primitives, and match the nearest existing component. Look at the sandbox first (`bun run
  sandbox` at the root, `apps/ui-sandbox`): every primitive in each state, in any theme, two side
  by side. Don't invent colors, radii, shapes or tinted boxes; if something is really missing, add
  a token or primitive and say so.
- **Reuse a primitive** for anything clicked, picked, typed into or read as a label. Differ with a
  `className` (merged through `cn`) or a prop, never by copying its look. When nothing fits, ask
  before adding one (what, where else, why none fits). A new primitive gets a section in the
  sandbox (`apps/ui-sandbox/src/page/sections/`, named in `SECTIONS`; its coverage test fails
  without one) and its states in `apps/ui-sandbox/test/page.test.ts`.
- The primitives: `Button`, `IconButton`, `Field` (`end` after the text, `invalid`), `TextArea`,
  `Select`, `ChipSelect` (a list of names), `Menu` (`MenuItem` (`checked`: one of a few, a tick at its
  end), `MenuSwitch`, `MenuSection`, `MenuPanel`, `openAt` for a right-click), `Segmented`, `Switch`,
  `Stepper` (`home` resets; `zoom.ts`'s `stepIn` / `stepZoom` step a value), `Tab` (`flat` for editor
  tabs; `label` for an icon tab; a strip's tabs move by dragging with `tabSort`'s `startTabDrag` from
  `onPointerDown`), `WindowTabs` (a desktop app's strip of tabs in its title bar), `Tag` (`onRemove` for
  a ×), `TextLink` (`quiet`: underlined under the pointer only), `Disclosure`, `ListRow` / `listRow()`,
  `RecentList` (a start screen's recent folders, worktrees under one), `Chip`, `Choice` / `ChoiceList` /
  `Checkbox` (a tick inline), `Tip` / `tipAttrs`, `HoverCard`, `TopBar`, `Brand` (the app's `name`),
  `Swatch`, `ThemeMenu`, `StatusBar`, `Kbd`, `Spinner`, `FileStatus` (`StatusLetter`'s `letter`: git's
  own), `ProgressRing`, `CopyCommand` (`quiet`: a value in its place, a sha; "Copied" rolls in), `Banner` (something wrong, in a `tone`, with its `actions`;
  `wrap`, `alert`, `inset` when it sits in the page), `Empty` (a pane with nothing to show), `Skeleton`
  / `Pending`, `Modal` (`closeButton`, `bar`, `titleEnd`, `width` sm / md / lg / full, `keepMounted`;
  `DIALOG` and `SCRIM_DIALOG` for a dialog of an app's own, as lens's search palette), `Lightbox`,
  `SettingRow` / `SettingsTitle`, `ClearDataDialog` (Clear saved data, on `clear.ts`'s kinds), `KeyList`
  (`KeyGroups`, `KeyGroup`, `KeyRow`: a ? dialog's list), `Resizer` (a panel's edge, with keys), `Roll`
  / `Ticker` (a count, a clock), `ErrorBoundary` / `CrashPanel` (the app's name as `app`). Every
  control's `size` names a control height: `xs` 22 · `sm` 26 · `md` 30 · `lg` 36 (Button, IconButton,
  Field, Segmented, Select, Skeleton). What floats over the page (a menu, a hover card, a tooltip, a
  list of suggestions) takes `Menu.tsx`'s `FLOAT`, and a row in it `ITEM`. The UI sizes every app offers
  are `zoom.ts`'s `UI_ZOOMS`. Helpers in `base.css`: `.dot` (`.pulse` for live), `.eyebrow`, `.caret`,
  `.spin`, `.pending`, and `[data-was]` (the old text `rollLabel` and `rollChar` roll away); a new one
  only for generated HTML or many readers.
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
  `-lg` 36; disabled `opacity-(--disabled)` (check.ts fails another); elevation `shadow-1` (card,
  tooltip), `-2` (menu), `-3` (dialog); layers `z-(--z-sticky|float|tip)`. Tints are `--tint*` over transparent (`--tone` + `bg-tone-tint`,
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
