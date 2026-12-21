// The themes the apps offer: the suggested four (themes.json, written by scripts/generate.ts with
// derive.ts, so no app needs Shiki for them), and how a page wears a theme: on its DOM (`applyTheme`)
// or in the markup a server sends (`rootAttributes`), so its first paint is already in it. Pure:
// pages, floorplan's SDK and the Electron main processes all bundle this file.
import themes from './themes.json' with { type: 'json' };
import { chromeColorProperties, diffColorProperties, hexColor, type ChromeColors, type DiffColors } from './colors.ts';

export interface ThemeSwatch {
  name: string;
  bg: string;
  fg: string;
  accent: string;
  /** The chrome's colors from the theme's workbench ones; null: the tokens' own mixes */
  chrome: ChromeColors | null;
}

/** What a page paints: a swatch's colors, and the theme's diff colors where the page shows a diff (lens's viewer) */
export type ThemePaint = Pick<ThemeSwatch, 'fg' | 'bg' | 'accent' | 'chrome'> & { diff?: DiffColors | null };

/** The themes every theme menu suggests, in its order; any other is lens's alone (a Shiki theme it derives) */
export const SUGGESTED_THEMES = ['andromeda-italic', 'github-dark', 'github-light', 'monokai'];

export const THEMES = themes as ThemeSwatch[];
/** The theme every app starts in (lens's config default reads it) */
export const DEFAULT_THEME = 'andromeda-italic';

export const isThemeName = (name: string): boolean => THEMES.some((theme) => theme.name === name);

/** The theme a name paints; an unknown one paints the default. */
export const themeNamed = (name: string): ThemeSwatch =>
  THEMES.find((theme) => theme.name === name) ?? THEMES.find((theme) => theme.name === DEFAULT_THEME)!;

/** Whether a theme's background is light: the page then takes the light set of the fixed colors (diff, signals). */
export function isLightColor(color: string): boolean {
  const hex = hexColor((color || '').trim());
  if (!hex) return false;
  const [red, green, blue] = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)) as [
    number,
    number,
    number,
  ];
  return 0.299 * red + 0.587 * green + 0.114 * blue > 140;
}

/**
 * What painting a theme sets on <html>: its appearance, and each custom property (null: removed, so the
 * tokens' own mix applies). The diff's properties only when the paint carries `diff` (null: removed too).
 */
export function themeAttrs(theme: ThemePaint): {
  appearance: 'light' | 'dark';
  properties: [string, string | null][];
} {
  return {
    appearance: isLightColor(theme.bg) ? 'light' : 'dark',
    properties: [
      ['--code-fg', theme.fg],
      ['--code-bg', theme.bg],
      ['--theme-accent', theme.accent],
      ...(theme.diff === undefined ? [] : diffColorProperties(theme.diff)),
      ...chromeColorProperties(theme.chrome),
    ],
  };
}

/** Paints a theme on an element (the page's <html>): the tokens' inputs. */
export function applyTheme(root: HTMLElement, theme: ThemePaint): void {
  const { appearance, properties } = themeAttrs(theme);
  for (const [name, value] of properties) {
    if (value) root.style.setProperty(name, value);
    else root.style.removeProperty(name);
  }
  root.dataset.appearance = appearance;
}

/** A plain hex color: the only kind written into markup (a repository's own theme names its colors). */
const HEX = /^#[0-9a-f]{3,8}$/i;

const escapeAttribute = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * The same as attributes for a served page's <html> tag (with a leading space), so its first paint is
 * in the theme. '' when fg, bg or accent isn't plain hex: the page then paints itself when it starts.
 * A chrome or diff color that isn't is left out. `style`: declarations after the colors (lens's zoom).
 */
export function rootAttributes(theme: ThemePaint, style = ''): string {
  if (![theme.fg, theme.bg, theme.accent].every((color) => HEX.test(color))) return '';
  const { appearance, properties } = themeAttrs(theme);
  const colors = properties
    .flatMap(([name, value]) => (value && HEX.test(value) ? [`${name}:${value}`] : []))
    .join(';');
  return ` data-appearance="${appearance}" style="${escapeAttribute(colors + style)}"`;
}
