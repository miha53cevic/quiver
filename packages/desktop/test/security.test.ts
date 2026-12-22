// The shared lock-down, driven with stand-ins for Electron's parts: what the scheme serves, the one permission,
// and where a page may go.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  appScheme,
  holdToOrigin,
  isAppPage,
  lockPermissions,
  originOf,
  pagePreferences,
  registerScheme,
} from '../src/security.ts';

const dist = mkdtempSync(join(tmpdir(), 'desktop-security-'));
for (const name of ['app.html', 'app.js', 'app.css', 'secret.txt'])
  writeFileSync(join(dist, name), name.endsWith('.html') ? '<!doctype html><html><body></body></html>' : name);

const scheme = appScheme({
  scheme: 'demo-app',
  pages: ['app'],
  distDir: dist,
  csp: "default-src 'none'",
  htmlAttributes: (page) => ` data-page="${page}"`,
  otherHost: (host, pathname) => (host === 'avatar' && pathname === '/ada' ? new Response('png') : null),
});

test("the scheme serves the pages' files only, under the CSP, a page in its attributes", async () => {
  assert.equal(scheme.origin, 'demo-app://app');
  const page = scheme.serve(new Request('demo-app://app/app.html'));
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('content-security-policy'), "default-src 'none'");
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(page.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.match(await page.text(), /<html data-page="app">/);
  assert.equal(
    scheme.serve(new Request('demo-app://app/app.js')).headers.get('content-type'),
    'text/javascript; charset=utf-8',
  );
  for (const url of [
    'demo-app://app/secret.txt',
    'demo-app://app/sub/app.js',
    'demo-app://app/%2e%2e/secret.txt',
    'demo-app://other/app.js',
    'demo-app://app/',
  ])
    assert.equal(scheme.serve(new Request(url)).status, 404, url);
  assert.equal(
    await scheme.serve(new Request('demo-app://avatar/ada')).text(),
    'png',
    'another host, answered by the app',
  );
  assert.equal(scheme.serve(new Request('demo-app://avatar/bob')).status, 404);
});

test('the scheme registers as a standard, secure one', () => {
  const registered: unknown[] = [];
  registerScheme({ registerSchemesAsPrivileged: (schemes) => registered.push(...schemes) }, 'demo-app');
  assert.deepEqual(registered, [{ scheme: 'demo-app', privileges: { standard: true, secure: true } }]);
});

test('a page gets the clipboard and nothing else, and downloads nothing', () => {
  let request: (contents: unknown, permission: string, answer: (ok: boolean) => void) => void = () => {};
  let check: (contents: unknown, permission: string) => boolean = () => true;
  let download: (event: { preventDefault(): void }) => void = () => {};
  lockPermissions({
    setPermissionRequestHandler: (handler) => (request = handler),
    setPermissionCheckHandler: (handler) => (check = handler),
    on: (_event, listener) => (download = listener),
  });
  const answers: boolean[] = [];
  for (const permission of ['clipboard-sanitized-write', 'clipboard-read', 'media', 'notifications'])
    request(null, permission, (ok) => answers.push(ok));
  assert.deepEqual(answers, [true, false, false, false]);
  assert.equal(check(null, 'clipboard-sanitized-write'), true);
  assert.equal(check(null, 'geolocation'), false);
  let prevented = false;
  download({ preventDefault: () => (prevented = true) });
  assert.ok(prevented);
});

test('a page stays on its home origin, opens no windows and embeds nothing; one with no home goes nowhere', () => {
  type Listener = (event: { preventDefault(): void; url?: string }, url?: string) => void;
  const made = (home: string | undefined) => {
    const listeners = new Map<string, Listener>();
    let windows: (() => { action: 'deny' }) | null = null;
    const contents = {
      home,
      setWindowOpenHandler: (handler: () => { action: 'deny' }) => (windows = handler),
      on: (event: string, listener: Listener) => listeners.set(event, listener),
    };
    created(null, contents);
    const prevented = (event: string, url: string) => {
      let stopped = false;
      const preventDefault = () => (stopped = true);
      listeners.get(event)!(event === 'will-frame-navigate' ? { preventDefault, url } : { preventDefault }, url);
      return stopped;
    };
    return { prevented, windows: () => windows?.() };
  };
  let created: (event: unknown, contents: any) => void = () => {};
  holdToOrigin<any>({ on: (_event, listener) => (created = listener) }, (contents) => contents.home);
  const app = made('demo-app://app');
  assert.deepEqual(app.windows(), { action: 'deny' });
  assert.equal(app.prevented('will-attach-webview', ''), true);
  for (const event of ['will-navigate', 'will-redirect', 'will-frame-navigate']) {
    assert.equal(app.prevented(event, 'demo-app://app/app.html'), false, event + ' home');
    assert.equal(app.prevented(event, 'https://example.com/'), true, event + ' away');
  }
  assert.equal(made('http://127.0.0.1:4100').prevented('will-navigate', 'http://127.0.0.1:4100/x'), false);
  assert.equal(
    made('http://127.0.0.1:4100').prevented('will-navigate', 'http://127.0.0.1:4101/x'),
    true,
    'another port',
  );
  assert.equal(made(undefined).prevented('will-navigate', 'demo-app://app/app.html'), true);
});

test("an IPC call counts only from the app's own page, framed at its origin", () => {
  assert.equal(isAppPage('demo-app://app', 'demo-app://app/app.html', 'demo-app://app'), true);
  assert.equal(isAppPage('demo-app://app', 'http://127.0.0.1:4100/', 'demo-app://app'), false, 'a frame elsewhere');
  assert.equal(isAppPage('http://127.0.0.1:4100', 'demo-app://app/app.html', 'demo-app://app'), false, 'a viewer');
  assert.equal(isAppPage(undefined, 'demo-app://app/app.html', 'demo-app://app'), false);
  assert.equal(isAppPage('demo-app://app', undefined, 'demo-app://app'), false);
  assert.equal(originOf('not a url'), null);
});

test("a page's preferences: sandboxed, nothing of Node, a preload only when given", () => {
  const app = pagePreferences({ preload: '/p.cjs', devTools: false });
  assert.equal(app.preload, '/p.cjs');
  assert.equal(app.sandbox && app.contextIsolation && !app.nodeIntegration && !app.webviewTag, true);
  const viewer = pagePreferences({ partition: 'persist:v', devTools: true });
  assert.equal('preload' in viewer, false);
  assert.equal(viewer.partition, 'persist:v');
});
