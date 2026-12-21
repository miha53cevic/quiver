# quiver

A family of tools for building software alongside agents.

| App | What it does | Install and releases |
|---|---|---|
| [lens](apps/lens) | The code review tool for the agentic era | [miha53cevic/lens](https://github.com/miha53cevic/lens) |
| [floorplan](apps/floorplan) | Plan with your agent in the browser | [miha53cevic/floorplan](https://github.com/miha53cevic/floorplan) |
| [sprig](apps/sprig) | See what state your agents left the repository in | [miha53cevic/sprig](https://github.com/miha53cevic/sprig) |

## Working on it

Bun 1.4 or newer.

```sh
bun install          # once, at the root
bun run test         # every app's tests
bun run lens test    # one app's (also: bun run sprig app, bun run floorplan planner …)
```

Each app's README covers installing and using it. All three are AGPL-3.0.
