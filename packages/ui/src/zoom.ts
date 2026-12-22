// The page's zoom: CSS `zoom` on <html>, with --ui-zoom beside it (the viewer's UI size, the
// launcher's in the app). What is measured on screen (getBoundingClientRect, a pointer's clientX,
// innerWidth) is in screen px, but a length a script sets (style.left, scrollTop) is zoomed again.
// So a script that turns the one into the other divides by the zoom first.

/** The UI sizes every app offers, in percent: the browser's own steps from 80 to 150. */
export const UI_ZOOMS: readonly number[] = [80, 90, 100, 110, 125, 150];

/** The step `delta` away from `value`, within `steps`; `fallback` for a value that isn't one of them. */
export function stepIn(steps: readonly number[], value: number, delta: number, fallback: number): number {
  const at = steps.indexOf(value);
  if (at < 0) return fallback;
  return steps[Math.max(0, Math.min(steps.length - 1, at + delta))]!;
}

/** The UI size a step away, staying within UI_ZOOMS; 100 for a size that isn't one of them. */
export const stepZoom = (zoom: number, delta: number): number => stepIn(UI_ZOOMS, zoom, delta, 100);

/** The zoom on <html>: 1 when there is none. */
export function pageZoom(): number {
  const zoom = parseFloat(document.documentElement.style.getPropertyValue('--ui-zoom'));
  return zoom > 0 ? zoom : 1;
}

/** A length measured on screen, as the CSS px to set it with. */
export function cssPx(screenPx: number): number {
  return screenPx / pageZoom();
}

/** Zooms the page to `percent`; 100 takes the zoom off. */
export function applyZoom(root: HTMLElement, percent: number): void {
  if (percent === 100) {
    root.style.removeProperty('zoom');
    root.style.removeProperty('--ui-zoom');
    return;
  }
  root.style.setProperty('zoom', String(percent / 100));
  root.style.setProperty('--ui-zoom', String(percent / 100));
}
