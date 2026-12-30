![](assets/logo.svg)

# sprig

A small visual git for macOS: see what state your agents left the repository in, and tidy up after them.

- **See** every branch's state (open, merged, stacked, gone?), its PR, the commit graph, worktrees, stashes and uncommitted work, with diffs.
- **Do** switch, pull, push, create, rename and delete branches; drag one branch onto another to rebase, merge or fast-forward; clean up merged branches and worktrees. Every destructive action asks first, and most can be undone for 30 s.
- Not here, on purpose: committing, opening PRs, cherry-picks, tags.

## Install

Apple silicon, macOS:

```sh
curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/sprig/install.sh | sh
```

The app is unsigned; the script puts it in `/Applications` (or `~/Applications`), and sprig updates itself after that.

You need `git`. For pull requests and avatars, also sign in to the [GitHub CLI](https://cli.github.com) with `gh auth login`.

AGPL-3.0.
