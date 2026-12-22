# ui-sandbox

Every `@quiver/ui` primitive in each of its states, and the design tokens, on a page in your browser.
It's where a control is looked at before it's used, and what a mock is checked against.

From the root of a quiver checkout (it never releases):

```sh
bun run sandbox                  # serves it on 127.0.0.1:4646 and opens it
bun run sandbox --no-open        # just the server
bun run sandbox --port 5000      # another port
```

The page reloads as you edit `packages/ui/src` or the sections. The top bar filters the sections,
sets the UI size, picks the theme, and shows a second theme beside the first. All of that is kept in
the URL, so a link opens the same view.
