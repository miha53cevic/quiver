![](assets/logo.svg)

# floorplan

**Plan with your agent before it builds.**

Your agent writes the plan as a page. You answer its decisions, comment on any part of it, and send.
Nothing gets built until you press **Build it**. Part of the [quiver](https://github.com/miha53cevic/quiver) family.

## Install

macOS (Apple silicon):

```bash
curl -fsSL https://raw.githubusercontent.com/miha53cevic/quiver/main/apps/floorplan/install.sh | sh
```

Installs the `floorplan` command and the `/floorplan` skill for your agent.

## Use it

In your agent, in the repository you're planning for:

```
/floorplan add a keyboard shortcut for the theme menu
```

The plan opens in your browser. Plans live in `.floorplan/`, which git ignores.

## Commands

| Command                   | What it does                                                  |
| ------------------------- | ------------------------------------------------------------- |
| `floorplan open <plan>`   | show a plan (reopens a closed one)                            |
| `floorplan list`          | this repository's plans                                       |
| `floorplan export <plan>` | the plan as one self-contained file to send                   |
| `floorplan update`        | install the latest release                                    |
| `floorplan uninstall`     | remove the command, the skill and `~/.floorplan` (plans stay) |

`floorplan help` lists the rest.

## License

[AGPL-3.0](LICENSE).
