# site — notes for Claude

Read quiver's root `CLAUDE.md` first: its rules hold here too, `@quiver/ui`'s design rules included.
This file adds the site's own.

- README.md lists: the commands, and how the site is hosted. Update it in the same change as a command.
- **Only the user deploys** (`bun run deploy`), as with releases. It never has a version or an `install.sh`.

## Layout

```
src/page/content.ts  every word of the page and the pictures it names
src/page/Page.tsx    the page; Tour.tsx an app's points and their pictures; main.tsx the browser's entry
src/build.ts         the page rendered to HTML with its script, styles and pictures, in dist/
src/server.ts        the dev server
shots/               takes the pictures: demo.ts the made-up project they show, one file per app, pictures/ the results
scripts/deploy.ts    dist/ to the `website` branch, as its only commit
```

## Rules

- **Plain words.** Say what an app does and what it doesn't. No praise, no quotes, no user counts, no numbers nobody
  measured. A claim is checked against the app before it's written, and a limit a visitor would hit is on the page.
- **Pictures are the real apps**, taken by `bun run shots` from this checkout, never drawn or edited. A change to how an
  app looks in one, or to a flow it shows, means running it again and looking at them.
- `shots/` is the one place outside an app that reaches into the apps' sources (sprig's Core and contract; floorplan
  and lens through their CLIs). The page itself imports only packages.
- **Everything works from any folder**: paths in the page are relative, since it's served under `/quiver/`.
- The page has to read without its script: `Page` renders the same on the server and in the browser.
- No version numbers on the page: nothing would keep them right.
