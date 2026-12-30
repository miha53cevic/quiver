# quiver — notes for Claude

A family of tools for building software alongside agents, in one repository. This file holds what
every app and package follows. Each app's `CLAUDE.md` adds only what is its own: read both.

- Don't use Claude's memory feature for this project. Durable guidance goes in these files.
- These files hold what holds across files, and why. How one module works goes in its header
  comment, changed in the same diff.
- Each app's README is for its users and stays short: what it does, install, use, and the list its
  `CLAUDE.md` gives. Update it in the same change as what it lists. quiver's own README is for
  developers.
- Each package's README says in a few plain sentences what it does, with one example, and names no app
  (more may come).

## Layout

```
apps/lens/          the code review tool: a CLI and an Electron app
apps/floorplan/     planning with your agent in the browser: a CLI
apps/sprig/         the git phase: an Electron app
apps/ui-sandbox/    every @quiver/ui primitive in each state: a local dev server (`bun run sandbox`)
apps/site/          quiver's website: one page, built into the `website` branch for GitHub Pages (`bun run site`)
packages/ui/        @quiver/ui: the design system (shadcn/ui on Base UI in quiver's colors: tokens, Tailwind theme, primitives, motion, the design checks)
packages/theme/     @quiver/theme: the suggested themes, how a swatch is derived, how a page wears one
packages/update/    @quiver/update: how every app updates itself (a desktop app's bundle swap in ./bundle)
packages/desktop/   @quiver/desktop: the Electron apps' shared parts (Forge config, security, smoke runner, icons, zip,
                    release build)
packages/tools/     @quiver/tools: the CLIs the apps run (finding a binary, the editors, gh)
packages/timings/   @quiver/timings: the timings file lens and floorplan keep, and its report
packages/release/   @quiver/release: how every app releases
.github/assets/     quiver's logo (logo.svg: the README's; the sandbox's favicon draws it bare)
```

The apps were separate repositories (now archived), imported with their history (`git log -- apps/<app>` reaches
each one's first commit; their old tags are `<app>-v*`). Their design system is `@quiver/ui`; each
app's `src/ui/` keeps only its own stylesheets and what only it draws.

## Running and testing

- Bun (>= 1.4) runs the `.ts` sources directly; there is no build step for running from source, and
  none for the packages: an app imports a package's TypeScript as it is (`"@quiver/theme":
  "workspace:*"`).
- `bun install` once at the root. `bun run test` at the root checks formatting, then runs every
  package's and app's tests, one after another (run together, the apps' server tests time out),
  in about 65 s. In an app or package, `bun run test` runs its typechecks and its tests. Tests
  import from `bun:test`.
- **Tests stay fast**: the apps' run their files in parallel, so a test waits on a condition (an
  `until`), never a fixed sleep; a sleep is only for "nothing happened", sized to the timer it
  outlasts. A timer the code waits on (a debounce, a grace, a kill) is an option the tests shorten;
  work a test never uses isn't started for it (lens's highlight threads, `LENS_NO_HIGHLIGHT_WARM`).
- **Test as you go, the whole once at the end.** While working, run the test files the change is
  about (`bun test test/session.test.ts` in the app) and `bun run typecheck`. When everything asked
  for is done, run `bun run test` once in each app or package the change touched, or at the root
  when it touches a package or more than one app, with a long timeout (it outlasts a 2-minute
  default). After a fix, run that app's `bun run test` again, not the root's.
- **Prettier formats all code** from the root (`.prettierrc`: 2 spaces, single quotes, 120 columns,
  `endOfLine: auto`; `.prettierignore` lists what's read as written): `bun run format`. It covers
  `ts`, `tsx`, `js`, `css` and `package.json`; Markdown and HTML stay as written.
- **Installs are isolated**: an app or package reaches only what its own `package.json` lists. A new
  import gets its dependency there, even a tool's sub-package (`@quiver/desktop`'s `@electron/fuses`
  beside `@electron-forge/plugin-fuses`). Tools every app uses (TypeScript, Prettier, the type
  packages, happy-dom) are root dev dependencies.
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
- **Packages stay usable from a page**: `@quiver/ui`, `@quiver/theme`, `@quiver/update`,
  `@quiver/tools/editorIds` and `@quiver/release/manifest` (which `@quiver/update` imports) import no
  Node, so browser code and page tsconfigs (no Node types) can import them. Each of
  those packages' `tsconfig.page.json` checks it in its `bun run test`. Node-only code sits in its own
  module (`@quiver/ui/check.ts` and `bundle.ts`, `@quiver/update/bundle`, the rest of `@quiver/tools`,
  `@quiver/timings`, `@quiver/release` itself). A package never imports an app: what it needs moves into
  it (`@quiver/theme` derives its own swatches, with Shiki as a dev dependency).

## Design (all apps)

Every app's UI wears `@quiver/ui`, and its rules hold everywhere:

@packages/ui/CLAUDE.md

## Desktop apps (lens, sprig)

- **Security isn't optional** (each app's `security.ts`, on `@quiver/desktop/security`): app pages are
  served from the app's own scheme under a strict CSP; every IPC call checks its sender and its arguments before anything
  runs; commands are spawned with argument lists, never a shell. Stored state is untrusted data.
- **Logic is tested without Electron**: only the glue (windows, menus, `security.ts`) imports
  `electron`; everything else takes its Electron parts as arguments and has tests.
- `bun run app:smoke` (`@quiver/desktop/smoke`) drives the real app through each screen and saves a
  picture of each in `dist/smoke/` (`-- --packed`: the app `app:dist` made): run it after changing glue or packing, and say so first (it opens a window on the
  user's screen). Look at the pictures before saying a UI change is done.
- Packing is Forge `package` with no makers (a folder, not an installer), each app's `forge.config.ts`
  given to `@quiver/desktop/forge`'s `forgeConfig`; nothing signs the apps.
- **Updates** are `@quiver/update/bundle`'s updater, given the app's identity (`APP`) and its
  Electron parts (`electronParts`, `checkDaily`): it takes `install.sh`'s steps, since Squirrel needs
  a signed app. It reads the app's entry of quiver's `releases.json` (`latestRelease`, which
  floorplan's `update` uses too) and downloads only from quiver's own releases; a check at most once
  a day (`isDue`) unless the reader asks. An app's addresses in quiver (`sourceUrl`,
  `installCommand`, `releaseUrl`) come from the package, never typed out.

## Releases

- ui-sandbox never releases: it has no version, no release script and no `install.sh`, and runs from the
  checkout only. Neither does site: the user deploys it by hand (`bun run deploy` in its folder), never Claude.
- Each app releases on its own, by hand from the user's Mac: `bun run release <patch|minor|major>`
  in its folder (`--dry-run` builds and prints the rest, changing nothing). Never by Claude, never a
  version bumped by hand.
- A release (`@quiver/release`) runs the tests of the app and of each package its `dependencies`
  list (their code ships in it), tags `<app>-v<x.y.z>` and publishes it here with the build, and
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
