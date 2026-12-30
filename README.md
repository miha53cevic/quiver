![](.github/assets/logo.svg)

# quiver

A family of tools for building software alongside agents.

- **[lens](apps/lens)**: the code review tool for the agentic era
- **[floorplan](apps/floorplan)**: plan with your agent in the browser
- **[sprig](apps/sprig)**: see what state your agents left the repository in

Each app's README has its one-line install. Their releases are [here](https://github.com/miha53cevic/quiver/releases),
tagged `<app>-v<x.y.z>`.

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
| `apps/ui-sandbox` | every `@quiver/ui` primitive in each state, on a local page: never released |
| `packages/ui` | `@quiver/ui`: the design system every app's pages wear (shadcn/ui on Base UI, in quiver's colors) |
| `packages/theme` | `@quiver/theme`: the themes every app offers, and how a page wears one |
| `packages/update` | `@quiver/update`: how every app updates itself |
| `packages/desktop` | `@quiver/desktop`: the Electron apps' Forge build, lock-down and smoke run |
| `packages/tools` | `@quiver/tools`: the CLIs the apps run for you (finding them, editors, gh) |
| `packages/timings` | `@quiver/timings`: the timings file and its report |
| `packages/release` | `@quiver/release`: how every app releases |

Packages are TypeScript used as is (no build step); an app lists one as `"@quiver/<name>": "workspace:*"`.

### Running an app from source

```sh
bun run lens lens <args>             # the lens CLI on the current checkout
bun run lens app                     # lens's desktop app
bun run floorplan planner <args>     # the floorplan CLI
bun run sprig app                    # sprig
bun run sandbox                      # the design system's sandbox, in your browser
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

A release runs the tests of the app and of each package it ships (the `workspace:` ones its
`dependencies` list), tags `<app>-v<x.y.z>`, publishes it here with the build, and sets the app's
entry in `releases.json`, which the apps' updaters and `install.sh` read. `main` is pushed last, so that file
never names a release that isn't there yet.

## License

AGPL-3.0, like each app.
