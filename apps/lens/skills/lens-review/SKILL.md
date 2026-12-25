---
name: lens-review
description: Write the lens viewer's agent review of a code diff — possible bugs, risks and questions under their lines, callers it may break, and an overview. Use when the user runs /lens-review or asks for a lens review of staged changes, a commit range, a branch, or a GitHub PR.
argument-hint: "[git diff args, e.g. --staged or main...feature | pr <url|number>]"
---

# lens review

Lens splits the diff into units and checks your answer; you write the review. Nothing
here needs an API key — you are the model.

1. Run `lens review prepare $ARGUMENTS`
   (no arguments = unstaged working-tree changes, same as `lens diff`).
2. Follow the instructions it prints. They are the source of truth for the result format,
   the rules and the length limits — they come from the installed lens, so they're current.
   If you can, hand the analysis to one subagent with a fresh context instead of doing it in
   the session that wrote the code: a fresh reviewer doesn't share the author's blind spots.
   One subagent does the whole run, every part in turn; don't spawn one per part.
3. Run the `lens review submit …` command from the instructions. If it rejects entries,
   fix exactly those and submit once more.
4. Tell the user the review is ready: the lens viewer picks it up and its header's **Review**
   opens it (`p`).

If `lens` isn't on the PATH, ask the user to install it from the lens desktop app (Settings → Agent).
