# ui-sandbox — notes for Claude

Read quiver's root `CLAUDE.md` first: its rules hold here too, `@quiver/ui`'s design rules included.
This file adds the sandbox's own.

- README.md lists: what it is, how to run it, its flags. Update it in the same change as a flag.
- It never releases and is never compiled: it runs from the checkout (`bun run sandbox` at the root,
  `bun run start` here).

## Layout

```
src/server.ts        Bun's dev server on the loopback: the page's HTML import, hot (bunfig.toml adds Tailwind)
src/page/main.tsx    the entry: @quiver/ui's stylesheets in the usual order, tooltips, the view the URL names
src/page/Sandbox.tsx the frame: top bar, the sections listed down the side, the sections (or two compare frames)
src/page/url.ts      what the page keeps, in its URL: theme, UI size, compare, bare (a compare frame)
src/page/Specimen.tsx Panel, Specimen (one named state), StateGrid (variants × states)
src/page/sections/   one file per area; index.ts lists them in order (SECTIONS) with the files each covers
test/                coverage (every primitive has a section), page (happy-dom), design, url, server
```

## Rules

- **It shows @quiver/ui and nothing else.** What draws one app's own subject stays in that app and
  its own tests. It imports no app.
- **Every primitive file has a section** that names it in `covers`: `test/coverage.test.ts` fails
  otherwise. A new primitive gets a section and its states in `test/page.test.ts` in the same change.
- **Every state is named.** A section shows each variant in each state a prop can put it in (sizes,
  pressed, selected, busy, disabled, empty, long text), each with a `Specimen` label or in a
  `StateGrid`. States the browser decides (hover, focus) are tried, not drawn.
- A section is made of the primitives and tokens it shows, like any page: the design test
  (`test/design.test.ts`) holds it to `check.ts`. `Specimen`, `Panel` and `StateGrid` are the
  sandbox's own frame, not a look for apps to copy.
- The page keeps nothing but its URL.
