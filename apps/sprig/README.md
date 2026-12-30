![](assets/logo.svg)

# sprig

A small visual git for macOS, in the [quiver](https://github.com/miha53cevic/quiver) family: floorplan plans, lens reviews, sprig shows what state the agents left the repository in, and tidies up after them.

- **See** every branch's state (open, merged, stacked, gone?), its PR, the commit graph, worktrees, stashes and uncommitted work, with diffs.
- **Do** switch, pull, push, create, rename and delete branches; drag one branch onto another to rebase, merge or fast-forward; clean up merged branches and worktrees. Every destructive action asks first, and most can be undone for 30 s.
- Not here, on purpose: committing, opening PRs, cherry-picks, tags.

## Install

Apple silicon, macOS:

```sh
curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/sprig/install.sh | sh
```

The app is unsigned; the script puts it in `/Applications` (or `~/Applications`), and sprig updates itself after that.

Needs `git`. With the [GitHub CLI](https://cli.github.com) signed in (`gh auth login`) it also shows PRs and avatars.

## Use

Open a repository (⌘O); each one is a tab. Double-click a branch to switch to it, right-click it for the rest, and drag it onto another to rebase, merge or fast-forward. Help → Keyboard Shortcuts lists the keys.

AGPL-3.0.
