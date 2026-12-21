// What the app's pages share: the code theme in the markup the main process serves (each page paints
// later themes with @quiver/theme's applyTheme, as the viewer does), and the page's API.

import { rootAttributes } from '@quiver/theme';
import { UI_ZOOM_DEFAULT, zoomStyle } from '../../cli-app/zoom.ts';
import type { LensAppApi, ThemeSwatch } from './api.ts';

declare global {
  interface Window {
    lensApp: LensAppApi;
  }
}

/**
 * The theme's attributes for the page's <html> tag (@quiver/theme's `rootAttributes`): the main process
 * writes them into the page it serves, so its first paint is in the theme (as the viewer's is,
 * `renderPage`). Nothing for a theme whose colors aren't plain ones: the page then takes its theme when
 * it starts. `zoom` is the UI's size, for the launcher's page (`zoomStyle` writes only numbers it knows).
 */
export function themeAttributes(theme: ThemeSwatch, zoom = UI_ZOOM_DEFAULT): string {
  return rootAttributes(theme, zoomStyle(zoom));
}
