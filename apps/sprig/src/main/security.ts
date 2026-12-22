// What the page may do (@quiver/desktop's security holds what every app's pages may). It's served from the app's
// own files under sprig-app://app with a strict CSP (no network, no remote script); avatars come from
// sprig-app://avatar/<login>, files the main process downloaded. Every page's home is the app's origin.

import { readFileSync } from 'node:fs';
import { app, protocol, session, type WebContents } from 'electron';
import {
  appScheme,
  holdToOrigin,
  isAppPage as fromAppOrigin,
  lockPermissions,
  pagePreferences as preferences,
  registerScheme,
  type AppScheme,
} from '@quiver/desktop/security';

const SCHEME = 'sprig-app';
export const APP_ORIGIN = SCHEME + '://app';
export const APP_URL = APP_ORIGIN + '/app.html';

const CSP = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  // the diff renderer writes its own <style>s; React writes style attributes
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: sprig-app://avatar",
  "font-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** Before the app is ready. */
export function registerAppScheme(): void {
  registerScheme(protocol, SCHEME);
}

export function pagePreferences(preload: string) {
  return preferences({ preload, devTools: !app.isPackaged });
}

/** Whether an IPC call comes from the app's own page. */
export function isAppPage(contents: WebContents | null | undefined, frameUrl: string | undefined): boolean {
  return !!contents && fromAppOrigin(APP_ORIGIN, frameUrl, APP_ORIGIN);
}

/**
 * Once, when the app is ready: serve the page's files and the avatars, lock the permissions, and hold every page
 * to the app's origin. The page is served with the theme's attributes, so its first paint is in the theme.
 */
export function lockDown(
  distDir: string,
  avatar: (login: string) => string | null,
  htmlAttributes: () => string,
): void {
  const scheme: AppScheme = appScheme({
    scheme: SCHEME,
    pages: ['app'],
    distDir,
    csp: CSP,
    htmlAttributes,
    otherHost(host, pathname) {
      const file = host === 'avatar' ? avatar(decodeURIComponent(pathname.slice(1))) : null;
      return file
        ? new Response(readFileSync(file), {
            headers: { 'content-type': 'image/png', 'cache-control': 'max-age=86400' },
          })
        : null;
    },
  });
  session.defaultSession.protocol.handle(SCHEME, (request) => scheme.serve(request));
  lockPermissions(session.defaultSession);
  holdToOrigin(app, () => APP_ORIGIN);
}
