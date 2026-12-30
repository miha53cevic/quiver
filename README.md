![](.github/assets/logo.svg)

# quiver

A family of tools for building software alongside agents.
See what they look like on [the website](https://miha53cevic.github.io/quiver/).

- **[floorplan](apps/floorplan)**: plan with your agent in the browser
- **[lens](apps/lens)**: the code review tool for the agentic era
- **[sprig](apps/sprig)**: see what state your agents left the repository in

Each app's README tells you how to install it.

## Developing

You need [Bun](https://bun.sh) 1.4 or newer, and macOS for the desktop apps.

```sh
bun install                        # once, at the root
bun run test                       # formatting, then every test

bun run floorplan planner <args>   # run an app from source
bun run lens app
bun run sprig app
bun run sandbox                    # every UI component, in your browser
bun run site dev                   # the website
```

The apps live in `apps/` and the code they share lives in `packages/`.

## Releasing

From the app's folder, on `main`, with everything pushed (needs the [GitHub CLI](https://cli.github.com)):

```sh
bun run release patch --dry-run    # see what it would do
bun run release patch              # or minor, major
```

## License

AGPL-3.0, like each app.
