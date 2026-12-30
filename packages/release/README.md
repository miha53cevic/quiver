# @quiver/release

How the apps are released.

One command runs the tests, bumps the version, builds the app and publishes it on GitHub. It also records the newest version in `releases.json`, which is how apps know there's an update.

```sh
bun run release <patch|minor|major>    # from an app's folder
```
