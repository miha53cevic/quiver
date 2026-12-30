// sprig's pictures: its page's real bundle over its real Core (src/main/core.ts), as its page tests run them, but drawn.
// Only Electron is missing.
import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser } from 'playwright-core';
import { bundlePage } from '@quiver/ui/bundle.ts';
import { Core } from '../../sprig/src/main/core.ts';
import { Settings } from '../../sprig/src/main/settings.ts';
import { Store } from '../../sprig/src/main/store.ts';
import { PARSERS, type Call } from '../../sprig/src/shared/contract.ts';
import { openPage, shoot } from './browser.ts';

const URL = 'http://sprig.local/';
/** What sprig's preload gives its page: calls go to `__call` (exposed below), events come in through `__emit` */
const BRIDGE = `
  const listeners = new Map();
  window.__emit = (name, payload) => listeners.get(name)?.forEach((listener) => listener(payload));
  window.sprig = {
    call: (name, ...args) => window.__call(name, args),
    on: (name, listener) => {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(listener);
      return () => listeners.get(name).delete(listener);
    },
  };`;

export async function sprigShots(browser: Browser, repo: string, home: string): Promise<void> {
  // never this machine's gh: one that's signed out
  const gh = join(home, 'gh');
  writeFileSync(gh, '#!/bin/sh\nexit 1\n');
  chmodSync(gh, 0o755);
  process.env.SPRIG_GH = gh;
  const { script, css } = await bundlePage(join(import.meta.dirname, '../../sprig/src/app/main.tsx'));
  const page = await openPage(browser);
  const settings = new Settings(home);
  settings.set({ ...settings.get(), useGh: false, fetchMinutes: 0 });
  const core = new Core(
    settings,
    new Store(home),
    {
      pickFolder: async () => null,
      openExternal: () => {},
      reveal: () => {},
      copy: () => {},
      version: '0.0.0',
      // an event before the page is up, or after it closed, has nobody to reach
      emit: (name, payload) =>
        void page
          .evaluate(([name, payload]) => (window as any).__emit?.(name, payload), [name, payload] as const)
          .catch(() => {}),
      setTitle: () => {},
      setZoom: () => {},
    },
    null,
  );
  try {
    await core.start();
    await core.openRepository(repo);
    await page.exposeFunction('__call', (name: Call, raw: unknown[]) => {
      const args = (PARSERS[name] as (args: unknown[]) => unknown[] | null)(raw);
      if (!args) throw new Error(`bad arguments for ${name}`);
      return (core.handlers[name] as (...args: unknown[]) => unknown)(...args);
    });
    await page.route(URL, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="root"></div><script>${BRIDGE}</script><script>${script}</script></body></html>`,
      }),
    );
    await page.goto(URL);
    await page.locator('[data-part="graph-row"]', { hasText: 'routes for share links' }).click();
    await page.locator('[data-part="detail"] [data-part="file"]').waitFor();
    await shoot(page, 'sprig-graph');

    await page.evaluate(() => {
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('application/x-sprig-branch', 'feat/share-list');
      const main = document.querySelector('[data-branch="main"]')!;
      main.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true }));
    });
    await page.locator('[data-part="drop"]').waitFor();
    await shoot(page, 'sprig-drop');
    await page.keyboard.press('Escape');

    await page.locator('[data-part="branch-cleanup-mark"]').click();
    await page.locator('[data-part="branch-cleanup"][data-open]').waitFor();
    await shoot(page, 'sprig-cleanup');
    await page.close();
  } finally {
    core.dispose();
  }
}
