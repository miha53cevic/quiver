# sprig — notes for Claude

Read quiver's root `CLAUDE.md` first: its rules hold here too (running and testing, code rules, design, desktop apps, releases, git). This file adds sprig's own.

- [README.md](README.md) lists: what sprig does, install, use. Update it in the same change as a new area of the app. Keys and settings stay out of it (Help → Keyboard Shortcuts and Settings list them), and so does each feature or interaction (resizing a column, what a chip shows); the app shows those.
- Commits are scoped `(sprig)`; the release notes list their subjects.

## Running and testing

- `bun run app` runs the app from the checkout (`forge.config.ts`, on `@quiver/desktop/forge`).
- `bun run test`: both typechecks (`tsconfig.json`: main process, git, tests; `tsconfig.app.json`: the page), then `bun test --parallel test/` (files spread over the cores, each with its own temp repositories; a test that spawns git and times out under that load sets its own timeout).
- `bun run app:smoke` (`scripts/smoke.ts`, `src/main/smoke.ts`) opens a fixture repository (`test/fixtures/smokeRepo.ts`) in the real app; `-- --packed` in the app `app:dist` made. A new screen or dialog gets a step there.
- **Page tests** (`test/page.<area>.test.ts`, harness `test/fixtures/page.ts`) run the page's real bundle in happy-dom, its `window.sprig` answered by a real Core on a temp repository. A behavior change gets a test there, asserting what the reader sees (`data-part`s, `data-*` state) and what was called.
- Git tests run against real temp repositories with a bare origin (`test/helpers.ts`, each a copy of one built once per process), never mocks. The session's tests are split by what they drive (`session.drop`, `session.origin`, `session.local`; their shared setups in `test/session.ts`), so `--parallel` spreads them.

## Layout

```
src/git/     git, run as a binary with argument lists (run.ts): reads, writes, parsers. No Electron.
src/gh/      the GitHub CLI: PRs, avatars. Read-only.
src/repo/    RepoSession: one repository's snapshot, watcher, fetch timer and write queue.
src/main/    Electron: core.ts (tabs and every call's handler, testable without Electron), window, security, menu.
src/shared/  types, the IPC contract (contract.ts: one parser per call), settings, the app's identity (release.ts).
src/app/     the React page (Zustand store, components); app.css, the two entrances utilities can't say.
src/ui/      sprig's own: its Tailwind entry and what only it draws (Wordmark).
             The design system is @quiver/ui.
```

`src/app` and `src/ui` import only from `src/shared` (no Node). Every call the page can make is in `contract.ts` with a parser; the main process checks the sender and the arguments before Core runs it.

## Code rules

- **Git safety**: every destructive action asks first in the bar's confirm (`src/app/components/Bar.tsx`; Cancel focused, the red button names the action), or a cleanup dialog, and, where git allows, returns an Undo. Writes and fetches run one at a time through RepoSession's queue. Reads use `GIT_OPTIONAL_LOCKS=0`; nothing prompts (`GIT_TERMINAL_PROMPT=0`; network calls run ssh in `BatchMode`, except over the user's own `core.sshCommand` or `GIT_SSH`).
- **Words in the UI**: a question's title asks ("Delete feat/tabs?") and its button says the verb ("Delete"). At most one short muted line, and only what changes the answer: what else goes, what would be lost. Say a thing once: a warning and its required tick don't repeat each other, and Undo isn't announced (its button shows after). No git flags, no paths: worktrees by `worktreeName`. Same for dialog descriptions, row hints and Settings' hints.
- **Keys**: letters, digits, ⏎ or `,` with ⌘ (and ⇧). Every key is in `shared/keys.ts`, which Help → Keyboard Shortcuts lists; `test/keys.test.ts` holds the menu's and the page's keys to it. Never punctuation that another layout reaches only with Option (`\`, `[`, `]`, `/`, `;`, `'`, `` ` ``).
