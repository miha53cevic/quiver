// The UI's size: the whole page zoomed, as a browser's or VS Code's zoom does. Pure: the server writes it
// on the page it sends, the viewer and the desktop app read and set it.

import { UI_ZOOMS } from '@quiver/ui/zoom.ts';

export const UI_ZOOM_DEFAULT = 100;

/**
 * A cookie, as the code's size is (codeSize.ts): the server reads it, so the page arrives at its size,
 * and cookies don't keep ports apart, so every repository's viewer opens at it.
 */
export const UI_ZOOM_COOKIE = 'lens-ui-zoom';

/** A cookie's value as a zoom: the default when it isn't one of the steps. */
export function parsedZoom(value: string | null | undefined): number {
  const zoom = Number(value);
  return UI_ZOOMS.includes(zoom) ? zoom : UI_ZOOM_DEFAULT;
}

/** The zoom a cookie header holds. */
export function savedZoom(cookies: string): number {
  const match = new RegExp('(?:^|; *)' + UI_ZOOM_COOKIE + '=([0-9]+)').exec(cookies);
  return parsedZoom(match?.[1]);
}

/**
 * What goes in the style of <html>: CSS `zoom`, and `--ui-zoom` for what the zoom gets wrong
 * (viewport units, --screen-w / --screen-h in tokens.css; pointer coordinates, ui/zoom.ts).
 * Nothing at the default. A page that is already showing zooms with @quiver/ui's applyZoom.
 */
export function zoomStyle(zoom: number): string {
  if (zoom === UI_ZOOM_DEFAULT || !UI_ZOOMS.includes(zoom)) return '';
  const factor = zoom / 100;
  return `;zoom:${factor};--ui-zoom:${factor}`;
}
