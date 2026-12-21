# quiver — notes for Claude

A family of tools for building software alongside agents, one repository. Each app keeps its own
`CLAUDE.md` with its rules: read the one for the app you're working in.

- Don't use Claude's memory feature for this project. Durable guidance goes in these files.

## Layout

```
apps/lens/        the code review tool (CLI + Electron app)       released on miha53cevic/lens
apps/floorplan/   planning with your agent in the browser (CLI)    released on miha53cevic/floorplan
apps/sprig/       the git phase (Electron app)                     released on miha53cevic/sprig
packages/         shared packages (the UI comes here next); none yet
```

The apps were separate repositories, imported with their history (`git log -- apps/<app>` reaches
back to each one's first commit; their old tags are `<app>-v*`).

## Workspace

- A Bun workspace: one `bun install` at the root, one `bun.lock`, one `.prettierrc`. Each app keeps
  its own scripts, tsconfigs and tests, run from its folder (`cd apps/lens && bun run test`) or from
  the root (`bun run lens test`, `bun run sprig app`). `bun run test` at the root runs all three apps'.
- Installs are isolated: an app reaches only the packages its own `package.json` lists, never one
  that another package happens to pull in. A new import gets its dependency in that app's
  `package.json`, even a tool's sub-package (`@electron-forge/core` beside `@electron-forge/cli`).
- A package's files aren't at a fixed path under an app's `node_modules`: find one by resolving it
  (`createRequire(...).resolve`), as lens finds TypeScript's native compiler (`lsp/find.ts`).

## Releases

- Each app releases on its own, by hand from the user's Mac: `bun run release <patch|minor|major>`
  in its folder (`scripts/release.ts`). Never by Claude, never a version bumped by hand.
- A release tags `<app>-v<x.y.z>` here and publishes `v<x.y.z>` with the build on the app's own
  repository (`REPOSITORY` in each app). Those repositories hold only releases, the README and
  `install.sh`, so installs and the apps' updaters (which read their `releases/latest`) never change.
- The notes are the subjects of the commits since the app's last tag that touch its folder.
- The apps' About panels name their source here (`SOURCE_URL`), as the AGPL asks.

## Git

Commit straight to `main`: no feature branches, no PRs. Conventional prefixes scoped to the app or
package (`feat(lens):`, `fix(floorplan):`, `chore(sprig):`, `fix(ui):`; `chore:` alone for the
root). No `Co-Authored-By` or other Claude attribution. Never push, and don't offer to: the user
does that.
