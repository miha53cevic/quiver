# site

quiver's website: one page that shows what floorplan, lens and sprig do.
It's at <https://miha53cevic.github.io/quiver/>.

```sh
bun run dev                  # the page on 127.0.0.1:4647, while you edit it
bun run build                # the files that ship, in dist/
bun run shots                # take the pictures again, from the apps in this checkout (or: shots lens)
bun run deploy --dry-run     # test and build, push nothing
bun run deploy               # test, build, and push the build to the `website` branch
```

`shots` needs a browser once: `bunx playwright-core install --no-remove chromium-headless-shell`.

GitHub Pages serves the `website` branch (Settings → Pages → Deploy from a branch → `website`, `/ (root)`).
Never edit that branch: each deploy replaces it.
