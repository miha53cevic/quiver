# @quiver/ui — notes for Claude

The design system every app's pages wear: shadcn/ui (base-nova: Base UI underneath, the Nova style) in quiver's
colors, with quiver's primitives over it, and the motion core. quiver's root `CLAUDE.md` holds too; these rules hold
for every app's UI, wherever it sits.

## Layout

```
src/styles/   tokens.css (the one place a token is set), tailwind.css (Tailwind's theme and preflight, the
              colors mapped; `@source '..'` scans the package), shadcn.css (shadcn's own, vendored),
              base.css (the page on top of preflight, and the few helpers)
src/shadcn/   shadcn's components as `shadcn add` writes them, vendored: `bun run shadcn [names…]` adds or
              refreshes them (scripts/shadcn.ts). Never edited by hand; check.ts doesn't read them
src/*.tsx     the primitives (quiver's API, a shadcn component inside); cn.ts, zoom.ts, motion.ts,
              tooltip.tsx, clear.ts (Clear saved data's kinds)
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
- Less motion asked for: `base.css` stops every animation and transition but `.animate-spin`, `.pulse`,
  `.pending` and `.keep-motion`. An app marks its own exceptions (a flash, a progress line) with
  `keep-motion`: its own sheet can't take one back from that rule.

## Design (all apps)

- **New UI follows the design system.** Before designing or mocking, read `tokens.css` and the
  primitives, and match the nearest existing component. A primitive is a thin mapping onto a
  shadcn component (`src/shadcn/`): its props in quiver's words, shadcn's look and Base UI's behavior
  (keys, focus, placing, dismissing). Where shadcn's part can't take what's needed (an anchor, a
  `keepMounted`), the primitive builds on Base UI's parts with shadcn's classes, and says so. Look at the sandbox first (`bun run
  sandbox` at the root, `apps/ui-sandbox`): every primitive in each state, in any theme, two side
  by side. Don't invent colors, radii, shapes or tinted boxes; if something is really missing, add
  a token or primitive and say so.
- **Reuse a primitive** for anything clicked, picked, typed into or read as a label. Differ with a
  `className` (merged through `cn`) or a prop, never by copying its look. When nothing fits, ask
  before adding one (what, where else, why none fits). A new primitive gets a section in the
  sandbox (`apps/ui-sandbox/src/page/sections/`, named in `SECTIONS`; its coverage test fails
  without one) and its states in `apps/ui-sandbox/test/page.test.ts`.
- The primitives: `Button`, `IconButton`, `Field` (`end` after the text, `invalid`), `TextArea`,
  `Select` (its value in `data-value`), `ChipSelect` (a list of names, on Combobox), `Menu` (under its
  `trigger`, or a `button` of the page's own; `MenuItem` (`checked`: one of a few, a tick at its end),
  `MenuSwitch`, `MenuSection`, `MenuPanel` (open where the page says: `anchor` an element or a point,
  `afterPress` for a right-click, `onClosed` once its exit is over); every menu stays in the page while shut and names its trigger in
  `data-menu-of`), `Segmented`, `Switch`,
  `Stepper` (`home` resets; `zoom.ts`'s `stepIn` / `stepZoom` step a value), `Tab` (`flat` for editor
  tabs; `label` for an icon tab; a strip's tabs move by dragging with `tabSort`'s `startTabDrag` from
  `onPointerDown`), `WindowTabs` (a desktop app's strip of tabs in its title bar), `Tag`, `TextLink` (`quiet`: underlined under the pointer only), `Disclosure`, `ListRow` / `listRow()`,
  `RecentList` (a start screen's recent folders, worktrees under one), `Chip`, `Choice` / `ChoiceList` /
  `Checkbox` (a tick inline), `Tip` / `tipAttrs`, `HoverCard`, `TopBar`, `Brand` (the app's `name`),
  `Swatch`, `ThemeMenu`, `StatusBar`, `Kbd`, `Spinner`, `Count` (how many wait: a round secondary Badge), `FileStatus` (`StatusLetter`'s `letter`: git's
  own), `ProgressRing`, `Progress` (the same as a line, with a `tone`), `CopyCommand` (`quiet`: a value in its place, a sha; "Copied" rolls in), `CopiedLabel` (the same
  roll in a copy `Button` of the page's own), `Banner` (something wrong, in a `tone`, with its `actions`;
  `wrap`, `alert`, `inset` when it sits in the page), `Empty` (a pane with nothing to show), `Card` (a surface holding one thing: `CardHeader`, `CardBody`; `onClick` for one that opens as a whole;
  `CARD`, its look for generated HTML; `flush` when
  its insides draw their own), `Message` (what the reader sent the agent; `queued`, `stale`), `Skeleton`
  / `Pending`, `Modal` (on Base UI's Dialog: `closeButton`, `bar`, `titleEnd`, `width` sm / md / lg / full,
  `keepMounted`; `DIALOG` and `SCRIM` for a dialog of an app's own on Base UI, as lens's search palette;
  open, a dialog is `[role="dialog"][data-open]`, its dim `[data-part="scrim"]`), `Lightbox`,
  `SettingRow` / `SettingsTitle`, `SettingsNav` (a settings page's pages at its side: `SettingsNavItem`,
  `SettingsNavGroup`), `ClearDataDialog` (Clear saved data, on `clear.ts`'s kinds), `KeyList`
  (`KeyGroups`, `KeyGroup`, `KeyRow`: a ? dialog's list), `Resizer` (a panel's edge, with keys; `axis="y"` for one across, a panel under the code), `Roll`
  / `Ticker` (a count, a clock), `ErrorBoundary` / `CrashPanel` (the app's name as `app`). Every
  control's `size` names a shadcn size: `xs` · `sm` · `md` (shadcn's default, `h-8`) · `lg` (Button,
  IconButton, Field, Segmented, Select, Skeleton). A surface that holds one thing is a `Card` (its ring,
  never a border or a shadow of its own); what floats over the page (a menu, a page's own floating bar) is shadcn's
  popover look (`rounded-lg bg-popover shadow-md ring-1 ring-foreground/10`), from the component that draws it. The UI sizes
  every app offers are `zoom.ts`'s `UI_ZOOMS`. Helpers in `base.css`: `.dot` (`.pulse` for live),
  `.eyebrow`, `.caret`, `.pending`, and `[data-was]` (the old text `rollLabel` and `rollChar` roll away); a
  spinner is Tailwind's `animate-spin`; a new helper only for generated HTML or many readers.
- **Styling is Tailwind v4** utilities in `className`; `clsx` for conditions. A stylesheet is the
  rare case: an app's `app.css` holds what utilities can't say, and its design test lists every
  stylesheet it has.
- **Hooks aren't classes**: tests and code find elements by `data-part`, state is `data-*`. A
  primitive puts its `data-part` before `{...props}`. A `base.css` helper is the exception.
- **Tokens**: components use shadcn's color tokens under shadcn's names (`--background`,
  `--foreground`, `--card`, `--popover`, `--primary` (the theme's accent), `--secondary`, `--muted`,
  `--muted-foreground`, `--accent` (the hover tint), `--destructive`, `--border`, `--input`,
  `--ring`) and quiver's own (`--faint`, the diff and signal colors, `--scrim`, the tints), mixed from
  the code theme's colors (`--<token>-src`, `@quiver/theme`), with a light set under
  `data-appearance='light'`. Never raw colors. The scales are Tailwind's own: its type steps +
  `text-code`, its spacing (check.ts fails a px off the 4px grid and an arbitrary padding, margin or
  gap), shadcn's radii from `--radius`, its shadows, layers `z-10` (sticky) and `z-50` (what floats);
  disabled is `opacity-50`. A retired quiver token or class (`--bg`, `--surface`, `h-control`,
  `shadow-1`, `--selected-bg`, …) fails check.ts. Tints are `--tint*` over transparent (`--tone` +
  `bg-tone-tint`, `border-tone-line`). Small-caps labels are `.eyebrow`.
- **Window size** is `--screen-w` / `--screen-h`, never `vw`/`vh`/`w-screen` (the UI zoom zooms
  those). A screen length set as a style or `scrollTop` goes through `cssPx` (`zoom.ts`).
- **Nothing jumps**: what appears by itself doesn't move what's on screen: it floats over it (sprig's bar), or its
  place is kept (a line of the same height, a skeleton of the real size, the widest words' width: an `inline-grid`
  with them in an invisible `after:`, as `Tab` keeps its selected width). What must take space grows into it
  (`growOpen`, `growClosed`; `morphWidth` for a control whose words change).
  Never by stretching a button past its words: a floating bar that changes width on the reader's own click (lens's
  Viewed pill) is fine, and looks better than a wide button with empty space in it.
- **Motion** is short and only for what just changed, never what the page arrives with. Popovers,
  menus, dialogs and tooltips play shadcn's (tw-animate-css's `animate-in` / `animate-out`); the
  page's own timings come from the `--motion*` tokens; CSS where it can, otherwise `motion.ts`: ref callbacks `riseIn` / `fadeIn` / `widenIn`, or after the change
  `slideIn`, `growOpen`, `morphWidth`, `pop`, `flip`, `crossFade`; exits `slideOut`, `growClosed`, `narrowOut`,
  called off by `stay`. An app's own motion builds on `animate`, `leave` and `MOTION` (floorplan's
  dock), in the app.
- **States are shadcn's**: hover and the row a menu or list has highlighted are `bg-accent`; selected
  (a list's row, a tab) is `data-selected:` / `data-active:` `bg-accent` with `font-medium`; pressed
  (a toggle, a filter tag) is `aria-pressed:bg-muted`, but a Segmented's picked option is raised on a track,
  as a tab is (`bg-muted` alone vanishes on a dialog's `--popover`); on (a switch, a checkbox) and primary buttons
  are solid `--primary`, the theme's one highlight color. Green, red and the signal colors keep
  their meaning.
- **Skeletons** (shadcn's, `data-part="skeleton"`) only for what isn't there yet; what's on screen
  stays while it reloads. Waits under 150 ms show nothing (`animate-[wait-hidden_150ms]`).
- **Tooltips** are shadcn's Tooltip, the page's one (`tipAttrs` marks an element, `tooltip.tsx` shows
  it against it, so an answer's HTML gets one too; each page calls `installTooltips()`), never a
  native `title` except on frames, and only where a control's look
  doesn't say what it does. An `IconButton`'s label is its tooltip, with its key; `tip={false}`
  when the icon says it (✕, a trash can). A button with words or a menu row that names itself
  gets none; text gets one only when it's cut off (`{ cut: true }`) or the tooltip adds something.
