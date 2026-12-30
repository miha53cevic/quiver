// `bun run build`: the site as files GitHub Pages can serve, in dist/. React renders the page to HTML once, here, so it
// arrives with its text in it; site.js then makes it interactive (src/page/main.tsx). Every path is relative: the site
// is served under /quiver/, and would be the same on a domain of its own.
import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import tailwind from 'bun-plugin-tailwind';
import { rootAttributes, themeNamed } from '@quiver/theme';
import { DESCRIPTION, SITE_URL } from './page/content.ts';
import { Page } from './page/Page.tsx';

const PAGE = join(import.meta.dirname, 'page');
export const PICTURES = join(import.meta.dirname, '..', 'shots', 'pictures');
export const DIST = join(import.meta.dirname, '..', 'dist');

/** Puts `to` where `from` is in the page's template; a template that lost its place fails the build. */
function put(html: string, from: string, to: string): string {
  if (html.split(from).length !== 2) throw new Error(`src/page/index.html should have one ${from}`);
  // a function: "$&" in the page's text would mean something in a plain replacement
  return html.replace(from, () => to);
}

/** Bundled by itself rather than by @quiver/ui's bundlePage, which keeps names for crash reports: half the size. */
async function bundle(): Promise<{ js: string; css: string }> {
  const result = await Bun.build({
    entrypoints: [join(PAGE, 'main.tsx')],
    target: 'browser',
    define: { 'process.env.NODE_ENV': '"production"' },
    minify: true,
    plugins: [tailwind],
    throw: true,
  });
  const output = (extension: string) => result.outputs.find((file) => file.path.endsWith(extension))!.text();
  return { js: await output('.js'), css: await output('.css') };
}

export async function build(out = DIST): Promise<void> {
  const { js, css } = await bundle();
  // as main.tsx renders it, so React takes it over as it is
  const body = renderToString(createElement(StrictMode, null, createElement(Page)));
  // the files keep their names from build to build, and GitHub Pages lets a browser keep them for ten minutes: the hash
  // stops a new page from meeting an old script
  const version = Bun.hash(js + css).toString(36);
  let html = await Bun.file(join(PAGE, 'index.html')).text();
  html = put(html, '<html lang="en">', `<html lang="en"${rootAttributes(themeNamed('andromeda-italic'))}>`);
  html = put(html, '<div id="root"></div>', `<div id="root">${body}</div>`);
  html = put(html, '    <script type="module" src="./main.tsx"></script>\n', '');
  html = put(
    html,
    '  </head>',
    [
      `    <meta name="description" content="${DESCRIPTION}" />`,
      '    <meta property="og:title" content="quiver" />',
      `    <meta property="og:description" content="${DESCRIPTION}" />`,
      `    <meta property="og:url" content="${SITE_URL}" />`,
      `    <meta property="og:image" content="${SITE_URL}shots/share.png" />`,
      '    <meta name="twitter:card" content="summary_large_image" />',
      `    <link rel="stylesheet" href="site.css?${version}" />`,
      `    <script type="module" src="site.js?${version}"></script>`,
      '  </head>',
    ].join('\n'),
  );
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await Promise.all([
    Bun.write(join(out, 'index.html'), html),
    Bun.write(join(out, 'site.js'), js),
    Bun.write(join(out, 'site.css'), css),
    // GitHub serves the files as they are, without running Jekyll over them
    Bun.write(join(out, '.nojekyll'), ''),
    cp(PICTURES, join(out, 'shots'), { recursive: true }),
  ]);
}

if (import.meta.main) {
  await build();
  console.log(`site: built in ${DIST}`);
}
