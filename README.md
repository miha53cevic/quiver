# quiver

A family of tools for building software alongside agents.

- **[lens](https://github.com/miha53cevic/lens)**: the code review tool for the agentic era
- **[floorplan](https://github.com/miha53cevic/floorplan)**: plan with your agent in the browser
- **[sprig](https://github.com/miha53cevic/sprig)**: see what state your agents left the repository in

Install them from those pages: each holds its app's releases and one-line installer. This
repository is where all three are developed.

## Developing

You need [Bun](https://bun.sh) 1.4 or newer, macOS for the desktop apps (lens's app and sprig), and
the [GitHub CLI](https://cli.github.com) for releases.

```sh
bun install       # once, at the root: every app and package
bun run test      # formatting, then every package's and app's tests
bun run format    # format the code
```

### Layout

| Folder | What it is |
|---|---|
| `apps/lens` | the code review tool: a CLI and an Electron app |
| `apps/floorplan` | planning with your agent in the browser: a CLI |
| `apps/sprig` | the git phase: an Electron app |
| `packages/theme` | `@quiver/theme`: the themes every app offers |
| `packages/desktop` | `@quiver/desktop`: the Electron apps' updater and build steps |
| `packages/release` | `@quiver/release`: how every app releases |

Packages are TypeScript used as is (no build step); an app lists one as `"@quiver/<name>": "workspace:*"`.

### Running an app from source

```sh
bun run lens lens <args>             # the lens CLI on the current checkout
bun run lens app                     # lens's desktop app
bun run floorplan planner <args>     # the floorplan CLI
bun run sprig app                    # sprig
```

`bun run <app> <script>` runs any of an app's scripts from the root; inside `apps/<app>`, plain
`bun run <script>` does the same. Each app's README covers using it.

### Dependencies

Installs are isolated: an app or package can use only what its own `package.json` lists, so add a
dependency where it's imported (`cd apps/sprig && bun add <name>`). Tools every app uses
(TypeScript, Prettier, the type packages, happy-dom) are root dev dependencies.

### Releasing

From the app's folder, on `main`, with everything pushed:

```sh
bun run release patch --dry-run   # tests, builds, and prints what a release would do
bun run release patch             # or minor, major
```

A release tags `<app>-v<x.y.z>` here and publishes `v<x.y.z>` with the build on the app's own
repository, after updating that repository's `install.sh` and README to match this one's.

## License

AGPL-3.0, like each app.
