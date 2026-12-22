// What the page keeps, kept in its URL (it stores nothing else): `?theme=github-light&zoom=110&compare=monokai#g-tab`.
// A reload keeps it, and a link to one state can be pasted anywhere. `bare` is the page in a compare frame: the
// sections alone, without the frame's bars.
import { DEFAULT_THEME, isThemeName } from '@quiver/theme';

import { UI_ZOOMS as ZOOMS } from '@quiver/ui/zoom.ts';

/** The UI sizes the stepper offers, in percent: every app's (@quiver/ui) */
export { ZOOMS };

export interface View {
  theme: string;
  /** Percent; 100 is none */
  zoom: number;
  /** A second theme, shown beside the first in two frames; null: one page */
  compare: string | null;
  bare: boolean;
}

/** The view a URL's query names; what it names wrong falls back to the default. */
export function readView(search: string): View {
  const query = new URLSearchParams(search);
  const theme = query.get('theme') ?? '';
  const compare = query.get('compare') ?? '';
  const zoom = Number(query.get('zoom'));
  return {
    theme: isThemeName(theme) ? theme : DEFAULT_THEME,
    zoom: ZOOMS.includes(zoom) ? zoom : 100,
    compare: isThemeName(compare) ? compare : null,
    bare: query.has('bare'),
  };
}

/** The query for a view: what is at its default is left out. */
export function viewQuery(view: View): string {
  const query = new URLSearchParams();
  if (view.theme !== DEFAULT_THEME) query.set('theme', view.theme);
  if (view.zoom !== 100) query.set('zoom', String(view.zoom));
  if (view.compare) query.set('compare', view.compare);
  if (view.bare) query.set('bare', '');
  const text = query.toString().replace(/=(?=&|$)/g, '');
  return text ? '?' + text : '';
}
