// What the app's pages may do (@quiver/desktop's security holds what every app's pages may). The viewer shows
// code you didn't write and your agent's answers, so it is treated like any web page: sandboxed, no preload, in
// a partition of its own, held to its own address. The app's own pages are trusted, and still get only what
// they need.

import { app, protocol, session, type Session, type WebContents } from 'electron';
import {
  appScheme,
  holdToOrigin,
  isAppPage as fromAppOrigin,
  lockPermissions,
  pagePreferences,
  registerScheme,
} from '@quiver/desktop/security';
import type { ThemeSwatch } from '../shared/api.ts';
import { themeAttributes } from '../shared/page.ts';

const APP_SCHEME = 'lens-app';
export const APP_ORIGIN = APP_SCHEME + '://app';
/** Reviews keep their cookies in a profile of their own, apart from the app's pages. */
const VIEWER_PARTITION = 'persist:lens-viewer';

/** Only the app's own files run or style its pages: no inline or remote script, no requests anywhere. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  // React writes `style` attributes (a swatch's color)
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

/** Before the app is ready. */
export function registerAppScheme(): void {
  registerScheme(protocol, APP_SCHEME);
}

export function viewerSession(): Session {
  return session.fromPartition(VIEWER_PARTITION);
}

/** A page of the app: the preload's narrow API, and nothing of Node. */
export function appPagePreferences(preload: string) {
  return pagePreferences({ preload, devTools: !app.isPackaged });
}

/** A review's viewer: no preload at all, so no way to reach the app. */
export function viewerPreferences() {
  return pagePreferences({ partition: VIEWER_PARTITION, devTools: !app.isPackaged });
}

/** Where each page is allowed to be: its own origin, set when it is created. */
const homeOrigin = new WeakMap<WebContents, string>();

export function allowOrigin(contents: WebContents, origin: string): void {
  homeOrigin.set(contents, origin);
}

/** Whether a call from a page really comes from one of the app's own. */
export function isAppPage(contents: WebContents, frameUrl: string | undefined): boolean {
  return fromAppOrigin(homeOrigin.get(contents), frameUrl, APP_ORIGIN);
}

/**
 * Once, when the app is ready: serve the app's pages, lock both sessions' permissions, and hold every page (the
 * ones created later too) to its own origin. A page is served in the theme of the moment, so a new tab doesn't
 * flash the default one before its script has run.
 */
export function lockDown(distDir: string, theme: () => ThemeSwatch, zoom: () => number): void {
  const scheme = appScheme({
    scheme: APP_SCHEME,
    pages: ['shell', 'launcher', 'menu'],
    distDir,
    csp: CONTENT_SECURITY_POLICY,
    // the launcher's screens are at the UI's size; the strip and the theme menu stay at 100%
    htmlAttributes: (page) => themeAttributes(theme(), page === 'launcher' ? zoom() : undefined),
  });
  session.defaultSession.protocol.handle(APP_SCHEME, (request) => scheme.serve(request));
  lockPermissions(session.defaultSession);
  lockPermissions(viewerSession());
  holdToOrigin<WebContents>(app, (contents) => homeOrigin.get(contents));
}
