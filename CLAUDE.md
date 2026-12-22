# quiver — notes for Claude

A family of tools for building software alongside agents, in one repository. This file holds what
every app and package follows. Each app's `CLAUDE.md` adds only what is its own: read both.

- Don't use Claude's memory feature for this project. Durable guidance goes in these files.
- These files hold what holds across files, and why. How one module works goes in its header
  comment, changed in the same diff.
- Each app's README is for its users and stays short: what it does, install, use, and the list its
  `CLAUDE.md` gives. Update it in the same change as what it lists. quiver's own README is for
  developers.

## Layout

```
apps/lens/          the code review tool: a CLI and an Electron app
apps/floorplan/     planning with your agent in the browser: a CLI
apps/sprig/         the git phase: an Electron app
packages/theme/     @quiver/theme: the suggested themes, how a swatch is derived, how a page wears one
packages/update/    @quiver/update: how every app updates itself (a desktop app's bundle swap in ./bundle)
packages/desktop/   @quiver/desktop: the Electron apps' build steps (icons, zip, release build)
packages/release/   @quiver/release: how every app releases
```

The apps were separate repositories (now archived), imported with their history (`git log -- apps/<app>` reaches
each one's first commit; their old tags are `<app>-v*`). Each `src/ui/` is still a per-app copy of
lens's design system until it becomes a package: don't copy changes between apps by hand.

## Running and testing

- Bun (>= 1.4) runs the `.ts` sources directly; there is no build step for running from source, and
  none for the packages: an app imports a package's TypeScript as it is (`"@quiver/theme":
  "workspace:*"`).
- `bun install` once at the root. `bun run test` at the root checks formatting, then runs every
  package's and app's tests, one after another (run together, the apps' server tests time out).
  In an app or package, `bun run test` runs its typechecks and its tests. Run it before calling a
  change done. Tests import from `bun:test`.
- **Prettier formats all code** from the root (`.prettierrc`: 2 spaces, single quotes, 120 columns,
  `endOfLine: auto`; `.prettierignore` lists what's read as written): `bun run format`. It covers
  `ts`, `tsx`, `js`, `css` and `package.json`; Markdown and HTML stay as written.
- **Installs are isolated**: an app or package reaches only what its own `package.json` lists. A new
  import gets its dependency there, even a tool's sub-package (`@electron-forge/core` beside
  `@electron-forge/cli`). Tools every app uses (TypeScript, Prettier, the type packages, happy-dom)
  are root dev dependencies.
- A package's files aren't at a fixed path under an app's `node_modules`: find one by resolving it
  (`createRequire(...).resolve`), as lens finds TypeScript's native compiler (`lsp/find.ts`).
- **Compiled builds** (lens's CLI, floorplan's binary, the packed apps) have no files beside them:
  anything read at run time is an import (JSON as JSON, text `with { type: 'text' }`), never a path
  beside the sources.

## Code rules

- **Comments** say what the code can't: why, an invariant, a constraint or workaround, a unit or
  format, what `null` means, who relies on it. Never what the name, type or next line says. Fix or
  delete comments a change makes wrong.
- **TypeScript**: every tsconfig extends `tsconfig.base.json` (`strict`, `noUnused*`,
  `erasableSyntaxOnly`: no enums, namespaces or parameter properties). Imports carry `.ts`;
  type-only imports use `import type`.
- **Packages stay usable from a page**: `@quiver/theme`, `@quiver/update` and
  `@quiver/release/manifest` (which `@quiver/update` and floorplan's page import) import no Node, so
  browser code and page tsconfigs (no Node types) can import them. Each of those packages'
  `tsconfig.page.json` checks it in its `bun run test`. Node-only code sits in its own module
  (`@quiver/update/bundle`, `@quiver/release` itself). A package never imports an app: what it needs
  moves into it (`@quiver/theme` derives its own swatches, with Shiki as a dev dependency).

## Design (all apps)

The tokens (`src/ui/styles/tokens.css`) are the same in every app, and so are these rules.

- **New UI follows the design system.** Before designing or mocking, read `tokens.css` and the
  primitives, and match the nearest existing component. Don't invent colors, radii, shapes or tinted
  boxes; if something is really missing, add a token or primitive and say so.
- **Reuse a primitive** for anything clicked, picked, typed into or read as a label. Differ with a
  `className` (merged through `cn`) or a prop, never by copying its look. When nothing fits, ask
  before adding one (what, where else, why none fits).
- **Styling is Tailwind v4** utilities in `className`; `clsx` for conditions.
- **Hooks aren't classes**: tests and code find elements by `data-part`, state is `data-*`. A
  primitive puts its `data-part` before `{...props}`.
- **Tokens**: components use the semantic tokens (`--bg`, `--surface`, `--text`, `--muted`,
  `--line`, `--accent`, the diff and signal colors), mixed from the code theme's colors, with a
  light set under `data-appearance='light'`. Never raw colors. The scales are closed: type
  `text-2xs`…`text-2xl` + `text-code`; space on a 4px grid; radius `rounded-xs`…`rounded-full`;
  control heights `h-control-xs` 22 / `-sm` 26 / `h-control` 30 / `-lg` 36; elevation `shadow-1`
  (card, tooltip), `-2` (menu), `-3` (dialog); layers `z-(--z-sticky|float|tip)`. Small-caps labels
  are `.eyebrow`.
- **Window size** is `--screen-w` / `--screen-h`, never `vw`/`vh`/`w-screen` (the UI zoom zooms
  those). A screen length set as a style or `scrollTop` goes through `cssPx` (`src/ui/zoom.ts`).
- **Motion** is short and only for what just changed, never what the page arrives with. Timings
  come from the `--motion*` tokens; CSS where it can, otherwise `src/ui/motion.ts`.
- **One highlight color**: the theme's accent. Selected is `--selected-bg` / `--selected-ring`; the
  picked option of a switch or segmented control and primary buttons are solid `--accent`. Hover is
  `--hover-bg` (never `--surface-2`) and never replaces a selected look. Green, red and the signal
  colors keep their meaning.
- **Skeletons** only for what isn't there yet; what's on screen stays while it reloads.
- **Tooltips** are the app's own (`tipAttrs`), never a native `title` except on frames, and only
  where a control's look doesn't say what it does (icon-only buttons above all: their name and key).
  A button with words or a menu row that names itself gets none.

## Desktop apps (lens, sprig)

- **Security isn't optional** (each app's `security.ts`): app pages are served from the app's own
  scheme under a strict CSP; every IPC call checks its sender and its arguments before anything
  runs; commands are spawned with argument lists, never a shell. Stored state is untrusted data.
- **Logic is tested without Electron**: only the glue (windows, menus, `security.ts`) imports
  `electron`; everything else takes its Electron parts as arguments and has tests.
- `bun run app:smoke` drives the real app through each screen and saves a picture of each in
  `dist/smoke/`: run it after changing glue or packing, and say so first (it opens a window on the
  user's screen). Look at the pictures before saying a UI change is done.
- Packing is Forge `package` with no makers (a folder, not an installer); nothing signs the apps.
- **Updates** are `@quiver/update/bundle`'s updater, given the app's identity (`APP`) and its
  Electron parts (`electronParts`, `checkDaily`): it takes `install.sh`'s steps, since Squirrel needs
  a signed app. It reads the app's entry of quiver's `releases.json` (`latestRelease`, which
  floorplan's `update` uses too) and downloads only from quiver's own releases; a check at most once
  a day (`isDue`) unless the reader asks. An app's addresses in quiver (`sourceUrl`,
  `installCommand`, `releaseUrl`) come from the package, never typed out.

## Releases

- Each app releases on its own, by hand from the user's Mac: `bun run release <patch|minor|major>`
  in its folder (`--dry-run` builds and prints the rest, changing nothing). Never by Claude, never a
  version bumped by hand.
- A release (`@quiver/release`) tags `<app>-v<x.y.z>` and publishes it here with the build, and
  sets the app's entry in `releases.json` at the root. That file, not `releases/latest` (which in a
  repository of several apps names whichever shipped last), is what every updater and `install.sh`
  reads (`@quiver/release/manifest`); `main` is pushed after the release, so it never names a
  missing file. Never edit `releases.json` by hand.
- The apps' old repositories (`miha53cevic/lens`, `floorplan`, `sprig`) are archived. Their last
  release was each app's first from quiver, so installs from before updated into a version that
  reads `releases.json`.
- The notes are the subjects of the commits since the app's last tag that touch its folder.
- The apps' About panels name their source here (`SOURCE_URL`), as the AGPL asks.

## Git

Commit straight to `main`: no feature branches, no PRs. Conventional prefixes scoped to the app or
package (`feat(lens):`, `fix(floorplan):`, `chore(sprig):`, `refactor(theme):`; `chore:` alone for
the root). No `Co-Authored-By` or other Claude attribution. Never push, and don't offer to: the user
does that.
