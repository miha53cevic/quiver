![](src/desktop/icons/icon.ico)
# lens

**The code review tool for the agentic era.**

Agents write code faster than anyone can read it. lens makes reading it fast: it folds away the
noise, has your own coding agent review the change, its findings under their lines, and lets you ask it
questions as you read. lens needs no API key (your agent does the writing) and never edits your code.

![The agent's review: the overview and its sequence diagram, then one change, its possible bug marked real](docs/media/summary.gif)

- **Code**: folds what carries no review signal (imports, comments, guards, logging,
  boilerplate) into one-line pills, so you see where the behavior lives.
- **Review**: your agent reviews the change: possible bugs, risks, questions and callers it may
  break, each under its line, with an overview and drawings in a panel under the code. lens checks
  every claim against the code.
- **Ask**: ask your agent about the code you're reading; answers cite the lines.

![The Code view: a file's folds opened one by one, then side by side](docs/media/code.gif)

## Install

macOS (Apple silicon):

```bash
curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/lens/install.sh | sh
```

Then in the app, **App** (the plug in the tab strip) installs the `lens` command and the agent skills.

## Use it

1. Open lens and pick a repository and what to review: your changes, a branch, some commits, or a PR.
2. Read the code: the noise is folded, the behavior is left.
3. For a **Review**, run `/lens-review` in your agent in the same repository; to answer what you
   **Ask**, `/lens-ask`. Or pick an agent in Settings → AI, and lens runs it for both (**Review with
   agent** in the header).

From a terminal: `lens diff` (your uncommitted changes), `lens pr 123` (a GitHub PR), `lens <path>`
(files or folders, folded). `lens --help` lists the rest.

## Configuration

Add a `.lens.json` to your repository; it merges over [lens's defaults](lens.defaults.json)
(`"!x"` removes `x` from a list, `"base": false` replaces the defaults).

```json
{
  "foldLevel": 0,
  "folds": { "logging": false, "guard": 2 },
  "exclude": ["generated/**"]
}
```

| field | meaning |
| ----- | ------- |
| `foldLevel` | fold regions scored at or below this, `-1` for none (default `1`) |
| `folds` | per category (`import`, `comment`, `guard`, `logging`, `telemetry`, `error-boilerplate`, `accessor`, `barrel`, `data`): a score 0–3, or `false` to never fold |
| `callPatterns` | more calls to fold: `{ category, receivers, methods?, score? }` |
| `keepCommentMarkers` | comments containing these never fold (TODO and FIXME never do) |
| `keepDirective` | a region marked with it never folds (default `"lens:keep"`) |
| `testFilePatterns` | what counts as a test, for *hide tests* |
| `exclude` | files listed but never read |
| `theme` | the starting code theme: `"andromeda-italic"` (the default, [Andromeda](https://github.com/EliverLara/Andromeda) Italic, MIT) or any [Shiki theme](https://shiki.style/themes) |
| `buildPreviews` | the review includes UI previews and run-time diagrams (default `true`) |
| `typescriptLsp` | hovering a name shows its type, ⌘-click or Ctrl-click goes to its definition (default `false`) |
| `agent` | the agent lens runs itself: `"claude"`, or `null` for your own through the skills (default `null`) |
| `timings` | record how long lens's steps take (default `true`) |

The last four are also in Settings, which wins over the file. Folding works on
TypeScript and JavaScript; other files get diff markers and syntax colors.

## License

[AGPL-3.0](LICENSE).
