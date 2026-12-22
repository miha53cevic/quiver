// What a desktop app's pages may do, the parts both apps share. Its own pages are served from its files under a
// scheme of its own (`<scheme>://app`) with a strict CSP, never from the network; every page is sandboxed with
// nothing of Node, gets one permission (writing to the clipboard), downloads nothing, opens no windows, embeds
// nothing, and stays on its own origin. Each app's security.ts gives its scheme, its CSP and its pages, and what
// only it has (lens's viewer partition, sprig's avatars).
//
// Electron comes in as arguments, described here by the little that's used, so this is tested without it.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The host of the app's own pages: `<scheme>://app` */
export const APP_HOST = 'app';

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
};

/** A page's origin as scheme and host: a custom scheme's origin is "null" to URL. Null when it isn't a URL. */
export function originOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol + '//' + parsed.host;
  } catch {
    return null;
  }
}

interface SchemePrivileges {
  scheme: string;
  privileges: { standard: boolean; secure: boolean };
}

/**
 * Before the app is ready, as Electron asks (so apart from AppScheme, which the app makes later): the scheme
 * behaves like https, its own origin, with a CSP that means something.
 */
export function registerScheme(
  protocol: { registerSchemesAsPrivileged(schemes: SchemePrivileges[]): void },
  scheme: string,
): void {
  protocol.registerSchemesAsPrivileged([{ scheme, privileges: { standard: true, secure: true } }]);
}

export interface AppScheme {
  scheme: string;
  /** `<scheme>://app` */
  origin: string;
  /** What the scheme answers a request with: one of the pages' files, or not found. */
  serve(request: Request): Response;
}

export interface AppSchemeOptions {
  scheme: string;
  /** The app's pages: each is <name>.html, .js and .css in distDir, and nothing else is served */
  pages: string[];
  distDir: string;
  csp: string;
  /** Put on a page's <html> as it's served, so its first paint is in the theme */
  htmlAttributes(page: string): string;
  /** Another host of the scheme (sprig's avatars), answered here; null for not found */
  otherHost?(host: string, pathname: string): Response | null;
}

export function appScheme(options: AppSchemeOptions): AppScheme {
  const origin = options.scheme + '://' + APP_HOST;
  const files = new Set(options.pages.flatMap((page) => Object.keys(TYPES).map((extension) => page + '.' + extension)));
  const notFound = () => new Response('not found', { status: 404 });
  return {
    scheme: options.scheme,
    origin,
    serve(request) {
      const { host, pathname } = new URL(request.url);
      if (host !== APP_HOST) return options.otherHost?.(host, pathname) ?? notFound();
      const name = pathname.slice(1);
      if (!files.has(name)) return notFound();
      const extension = name.slice(name.lastIndexOf('.') + 1);
      const file = readFileSync(join(options.distDir, name));
      const body =
        extension === 'html'
          ? file.toString().replace('<html', () => '<html' + options.htmlAttributes(name.slice(0, -'.html'.length)))
          : file;
      return new Response(body, {
        headers: {
          'content-type': TYPES[extension],
          'content-security-policy': options.csp,
          'x-content-type-options': 'nosniff',
        },
      });
    },
  };
}

/** A page's preferences: sandboxed, nothing of Node. An app's own page gets its preload; a page that isn't the app's gets none. */
export function pagePreferences(options: { preload?: string; partition?: string; devTools: boolean }) {
  return {
    ...(options.preload !== undefined && { preload: options.preload }),
    ...(options.partition !== undefined && { partition: options.partition }),
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false,
    webviewTag: false,
    navigateOnDragDrop: false,
    spellcheck: false,
    devTools: options.devTools,
  };
}

interface Preventable {
  preventDefault(): void;
}

export interface SessionParts {
  setPermissionRequestHandler(
    handler: (contents: unknown, permission: string, answer: (ok: boolean) => void) => void,
  ): void;
  setPermissionCheckHandler(handler: (contents: unknown, permission: string) => boolean): void;
  on(event: 'will-download', listener: (event: Preventable) => void): unknown;
}

/** Writing to the clipboard (the copy buttons) is the one permission a page gets; nothing downloads. */
export function lockPermissions(session: SessionParts): void {
  const allowed = (permission: string) => permission === 'clipboard-sanitized-write';
  session.setPermissionRequestHandler((_contents, permission, answer) => answer(allowed(permission)));
  session.setPermissionCheckHandler((_contents, permission) => allowed(permission));
  session.on('will-download', (event) => event.preventDefault());
}

export interface ContentsParts {
  setWindowOpenHandler(handler: () => { action: 'deny' }): void;
  on(event: 'will-attach-webview', listener: (event: Preventable) => void): unknown;
  on(event: 'will-navigate' | 'will-redirect', listener: (event: Preventable, url: string) => void): unknown;
  on(event: 'will-frame-navigate', listener: (event: Preventable & { url: string }) => void): unknown;
}

/**
 * Every page, the ones made later too, opens no windows, embeds nothing, and goes nowhere but its home origin
 * (`homeOf`); a page with no home goes nowhere at all.
 */
export function holdToOrigin<Contents extends ContentsParts>(
  app: { on(event: 'web-contents-created', listener: (event: unknown, contents: Contents) => void): unknown },
  homeOf: (contents: Contents) => string | undefined,
): void {
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    contents.on('will-attach-webview', (event) => event.preventDefault());
    const stayHome = (event: Preventable, url: string) => {
      const home = homeOf(contents);
      if (home === undefined || originOf(url) !== home) event.preventDefault();
    };
    contents.on('will-navigate', stayHome);
    contents.on('will-redirect', stayHome);
    contents.on('will-frame-navigate', (event) => stayHome(event, event.url));
  });
}

/** Whether an IPC call's frame is one of the app's own pages, from a page whose home is the app's origin. */
export function isAppPage(home: string | undefined, frameUrl: string | undefined, appOrigin: string): boolean {
  return home === appOrigin && frameUrl !== undefined && originOf(frameUrl) === appOrigin;
}
