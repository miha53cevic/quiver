// Page tests: the page's real bundle in happy-dom, its `window.sprig` answered by a real Core (src/main/core.ts)
// over a real repository, through the contract's parsers as the main process does (window.ts). Only Electron is
// missing: the folder picker, the clipboard and the window are the Platform below, and what they were asked
// is in `page.platform`. Each test file runs its tests in order on the one page it opens.

import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { fireEvent } from '@testing-library/dom';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundlePage } from '@quiver/ui/bundle.ts';
import { Core, type Platform } from '../../src/main/core.ts';
import { Settings } from '../../src/main/settings.ts';
import { Store } from '../../src/main/store.ts';
import { PARSERS, type Call, type Events } from '../../src/shared/contract.ts';
import type { AppSettings } from '../../src/shared/settings.ts';
import type { Fixture } from '../helpers.ts';

const ENTRY = join(import.meta.dir, '..', '..', 'src', 'app', 'main.tsx');
let bundle: Promise<string> | null = null;

export interface SprigPage {
  core: Core;
  /** Every call the page made, its arguments as parsed */
  calls: [Call, unknown[]][];
  /** What the page asked of the window: copied text, opened links, the zoom */
  platform: { copied: string[]; opened: string[]; zooms: number[]; titles: string[] };
  /** The next answers to `call` wait for the returned function: what shows while it runs stays on screen */
  hold(call: Call): () => void;
  /** The names of the calls made since `since` (an index into calls) */
  callsSince(since: number): Call[];
  close(): Promise<void>;
}

/**
 * Opens the page on a Core with `repo` open in its tab (none: Start), its settings as given (gh off, no fetch
 * timer, unless they say otherwise).
 */
export async function openPage(repo: Fixture | null, settings: Partial<AppSettings> = {}): Promise<SprigPage> {
  bundle ??= bundlePage(ENTRY).then((built) => built.script);
  const script = await bundle;
  const home = mkdtempSync(join(tmpdir(), 'sprig-page-home-'));
  // never the machine's gh: one that's installed and signed out, answering at once
  const gh = join(home, 'gh');
  writeFileSync(gh, '#!/bin/sh\nexit 1\n');
  chmodSync(gh, 0o755);
  process.env.SPRIG_GH = gh;
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  /** After close(): calls and events no longer reach the page, so React has nothing left to render */
  let closed = false;
  const platformLog = { copied: [] as string[], opened: [] as string[], zooms: [] as number[], titles: [] as string[] };
  const platform: Platform = {
    pickFolder: async () => null,
    openExternal: (url) => void platformLog.opened.push(url),
    reveal: () => {},
    copy: (text) => void platformLog.copied.push(text),
    version: '1.0.0',
    emit: (name, payload) => listeners.get(name)?.forEach((listener) => listener(payload)),
    setTitle: (title) => void platformLog.titles.push(title),
    setZoom: (factor) => void platformLog.zooms.push(factor),
  };
  const store = new Settings(home);
  store.set({ ...store.get(), useGh: false, fetchMinutes: 0, ...settings });
  const core = new Core(store, new Store(home), platform, null);
  await core.start();
  if (repo) await core.openRepository(repo.repo);

  const calls: [Call, unknown[]][] = [];
  const held = new Map<Call, Promise<void>>();
  GlobalRegistrator.register({ url: 'sprig-app://app/app.html', width: 1400, height: 900 });
  // the highlighter's themes load once the window is idle: not here, where nothing draws
  Object.assign(window, { requestIdleCallback: () => 0 });
  // happy-dom lays nothing out: every box is the window's size, so the graph's virtual list (which reads its
  // scroller's clientHeight) draws rows instead of none
  for (const [name, size] of [
    ['clientHeight', 900],
    ['clientWidth', 1400],
  ] as const)
    Object.defineProperty(window.HTMLElement.prototype, name, { configurable: true, get: () => size });
  Object.assign(window, {
    sprig: {
      call: async (name: Call, ...raw: unknown[]) => {
        const parsed = (PARSERS[name] as (args: unknown[]) => unknown[] | null)(raw);
        if (!parsed) throw new Error('bad arguments for ' + name);
        calls.push([name, parsed]);
        await held.get(name);
        const result = await (core.handlers[name] as (...args: unknown[]) => unknown)(...parsed);
        // closed meanwhile: an answer now would render into a window that's gone
        return closed ? new Promise(() => {}) : result;
      },
      on: (name: keyof Events, listener: (payload: unknown) => void) => {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name)!.add(listener);
        return () => listeners.get(name)?.delete(listener);
      },
    },
  });
  document.body.innerHTML = '<div id="root"></div>';
  new Function(script)();
  await until(() => document.querySelector('[data-part="window-tabs"]'), 'the page');
  if (repo) await until(() => $$('[data-part="graph-row"]:not([data-skeleton])').length > 0, 'the graph');
  return {
    core,
    calls,
    platform: platformLog,
    hold(name) {
      let release = () => {};
      held.set(
        name,
        new Promise<void>((resolve) => {
          release = () => {
            held.delete(name);
            resolve();
          };
        }),
      );
      return () => release();
    },
    callsSince: (since) => calls.slice(since).map(([name]) => name),
    async close() {
      closed = true;
      listeners.clear();
      core.dispose();
      await Bun.sleep(50);
      await GlobalRegistrator.unregister();
      rmSync(home, { recursive: true, force: true });
    },
  };
}

/** Waits for the page to get somewhere: git runs for real, which takes real time. */
export async function until<T>(check: () => T, what = 'the page to update', ms = 8000): Promise<NonNullable<T>> {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = check();
    if (value) return value as NonNullable<T>;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
}

export const $ = (selector: string): HTMLElement | null => document.querySelector<HTMLElement>(selector);
export const $$ = (selector: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(selector)];
export const text = (selector: string): string => $(selector)?.textContent?.trim() ?? '';

export function must(selector: string): HTMLElement {
  const element = $(selector);
  if (!element) throw new Error(`nothing matches ${selector}`);
  return element;
}

export async function tick(): Promise<void> {
  for (let round = 0; round < 3; round++) await new Promise((resolve) => setTimeout(resolve, 0));
}

export async function click(selector: string | Element): Promise<void> {
  fireEvent.click(typeof selector === 'string' ? must(selector) : selector);
  await tick();
}

export async function rightClick(selector: string | Element): Promise<void> {
  fireEvent.contextMenu(typeof selector === 'string' ? must(selector) : selector, { clientX: 200, clientY: 200 });
  await tick();
}

/** A key pressed where the page listens for its shortcuts */
export async function press(
  key: string,
  options: KeyboardEventInit = {},
  target: Window | Element = window,
): Promise<void> {
  fireEvent.keyDown(target, { key, ...options });
  await tick();
}

export async function type(selector: string, value: string): Promise<void> {
  fireEvent.input(must(selector), { target: { value } });
  await tick();
}
