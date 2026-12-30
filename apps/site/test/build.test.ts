// The built site, as GitHub Pages gets it: its text is in the HTML, and it works from any folder.
import { afterAll, beforeAll, test } from 'bun:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MONOREPO } from '@quiver/release/manifest';
import { installCommand } from '@quiver/update';
import { build } from '../src/build.ts';
import { APPS, REPO_URL, SITE_URL } from '../src/page/content.ts';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const out = mkdtempSync(join(tmpdir(), 'quiver-site-test-'));
let html = '';

beforeAll(async () => {
  await build(out);
  html = readFileSync(join(out, 'index.html'), 'utf8');
}, 30_000);
afterAll(() => rmSync(out, { recursive: true, force: true }));

/** Text as React writes it into HTML */
const escaped = (text: string) => text.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');

test('the HTML has each app: its section, its words and its install command', () => {
  for (const app of APPS) {
    assert.ok(html.includes(`id="${app.name}"`), app.name);
    const words = [app.title, app.text, app.note, installCommand(app.name)];
    for (const text of [...words, ...app.shots.flatMap((shot) => [shot.title, shot.text])])
      assert.ok(html.includes(escaped(text)), text);
  }
});

test('each app is one of quiver’s, with the install.sh its command runs', () => {
  for (const { name } of APPS) {
    const path = `apps/${name}/install.sh`;
    assert.ok(installCommand(name).includes(`/main/${path} `));
    assert.ok(existsSync(join(ROOT, path)), path);
  }
  assert.equal(REPO_URL, `https://github.com/${MONOREPO}`);
});

test('every file the page names is there, by a relative path: it is served under /quiver/', () => {
  const paths = [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)].map((match) => match[1]!);
  const own = paths.filter((path) => !/^(https:|data:)/.test(path));
  assert.ok(own.length > 10, `only ${own.length} paths read`);
  for (const path of own) {
    assert.ok(!path.startsWith('/'), path);
    assert.ok(existsSync(join(out, path.split('?')[0]!)), path);
  }
  assert.ok(existsSync(join(out, '.nojekyll')));
});

test('a shared link’s picture is one the site has, by its whole address', () => {
  const image = html.match(/property="og:image" content="([^"]+)"/)![1]!;
  assert.ok(image.startsWith(SITE_URL));
  assert.ok(existsSync(join(out, image.slice(SITE_URL.length))));
});

test('the page arrives in Andromeda Italic', () => {
  assert.match(html, /<html lang="en" data-appearance="dark" style="[^"]*--code-bg:#23262E/i);
});
