// A swatch from a VS Code theme, as loaded: its accent, its chrome's workbench colors and its diff
// colors. Pure arithmetic over the theme's JSON; loading one (Shiki) is the caller's, so the shape is
// typed here and the package needs no Shiki. lens derives any theme it's given; scripts/generate.ts
// derives the suggested ones into themes.json.

import { CHROME_KEYS, hexColor, type ChromeColors, type ChromeToken, type DiffColors } from './colors.ts';
import { contrast, distance, mixOklab, over } from './mix.ts';
import { isLightColor, type ThemeSwatch } from './theme.ts';

/** A theme as Shiki resolves it (`highlighter.getTheme`) */
export interface LoadedTheme {
  name: string;
  fg: string;
  bg: string;
  /** The workbench colors, by VS Code key */
  colors?: Readonly<Record<string, string>>;
  settings: readonly {
    readonly scope?: string | readonly string[];
    readonly settings?: { readonly foreground?: string };
  }[];
}

const ACCENT_SCOPES = ['entity.name.function', 'support.function', 'entity.name.type', 'keyword'];

/**
 * The theme's accent for the chrome: the color it gives function names, so the buttons and highlights
 * belong to the theme. Falls back to the theme's foreground.
 */
export function accentOf(theme: LoadedTheme): string {
  for (const wanted of ACCENT_SCOPES) {
    // as TextMate matches: a rule's scope covers the scopes under it ("entity.name" colors
    // "entity.name.function"), and the most specific rule wins
    let best: { length: number; color: string } | null = null;
    for (const rule of theme.settings) {
      const color = rule.settings?.foreground;
      if (!color) continue;
      const scopes = typeof rule.scope === 'string' ? rule.scope.split(',') : (rule.scope ?? []);
      for (const scope of scopes.map((candidate) => candidate.trim())) {
        const covers = wanted === scope || wanted.startsWith(scope + '.');
        if (covers && !scope.includes(' ') && (!best || scope.length > best.length)) {
          best = { length: scope.length, color };
        }
      }
    }
    if (best) return best.color;
  }
  return theme.fg;
}

/**
 * The colors the theme gives VS Code's diff (`diffEditor.*`); null when it sets none, and VS Code's
 * defaults show.
 */
export function diffColorsOf(theme: LoadedTheme): DiffColors | null {
  const color = (key: string) => hexColor(theme.colors?.[`diffEditor.${key}Background`]);
  const diff: DiffColors = {
    addText: color('insertedText'),
    delText: color('removedText'),
    addLine: color('insertedLine'),
    delLine: color('removedLine'),
  };
  return Object.values(diff).some((value) => value !== null) ? diff : null;
}

/** The surfaces: one the same as the code would hide what it marks (Andromeda's selection is its editor's background). */
const SURFACES: ChromeToken[] = ['background', 'popover', 'accent'];

/**
 * The page's own background, where the theme paints none: the code's, mixed toward this share of it (tokens.css's
 * `--background`, dark and light; ui's test keeps the two in step).
 */
export const PAGE_MIX = {
  dark: { share: 0.82, toward: '#000000ff' },
  light: { share: 0.94, toward: '#9c7f3cff' },
} as const;

/** Under these a workbench color doesn't show where it's painted: a ring and hints as contrast, a fill and a line as distance */
const RING_CONTRAST = 3;
const HINT_CONTRAST = 4.5;
const FILL_DISTANCE = 3;

/**
 * The colors the theme gives VS Code's workbench, for the chrome (`CHROME_KEYS`); null when it sets
 * none the page can use, and the tokens' own mixes show. Left to the mixes: a surface the same as the code's
 * background, a grey focus ring, a line that sinks below the code, and anything that wouldn't show where the
 * page paints it (tokens.css): a ring or hints too faint on the page, a hover or a line too close to the page or a
 * popover (a popover is the theme's, else the code's background).
 */
export function chromeColorsOf(theme: LoadedTheme): ChromeColors | null {
  const codeBg = hexColor(theme.bg);
  const chrome = {} as ChromeColors;
  for (const [token, key] of Object.entries(CHROME_KEYS) as [ChromeToken, string][]) {
    const color = hexColor(theme.colors?.[key]);
    const hidden = SURFACES.includes(token) && color !== null && codeBg !== null && sameColor(color, codeBg);
    const grey = token === 'ring' && color !== null && saturation(color) < 0.3;
    const sunk = token === 'border' && color !== null && codeBg !== null && !standsOut(color, codeBg);
    chrome[token] = hidden || grey || sunk ? null : color;
  }
  if (codeBg) {
    const mix = PAGE_MIX[isLightColor(codeBg) ? 'light' : 'dark'];
    const page = chrome.background ?? mixOklab(codeBg, mix.share, mix.toward);
    const popover = chrome.popover ?? codeBg;
    if (chrome.ring && contrast(chrome.ring, page) < RING_CONTRAST) chrome.ring = null;
    if (chrome['muted-foreground'] && contrast(chrome['muted-foreground'], page) < HINT_CONTRAST)
      chrome['muted-foreground'] = null;
    if (chrome.border && distance(chrome.border, page) < FILL_DISTANCE) chrome.border = null;
    const hover = chrome.accent;
    if (hover && [page, popover].some((surface) => distance(over(hover, surface), surface) < FILL_DISTANCE))
      chrome.accent = null;
  }
  return Object.values(chrome).some((value) => value !== null) ? chrome : null;
}

/** The theme as the theme menus show it and the pages paint it */
export function swatchOf(theme: LoadedTheme): ThemeSwatch {
  return { name: theme.name, bg: theme.bg, fg: theme.fg, accent: accentOf(theme), chrome: chromeColorsOf(theme) };
}

/**
 * Whether a line stands out on the page, which is the code's background taken further from the text
 * (darker on a dark theme): only when the line goes the other way, toward the text. A VS Code border can
 * go either way, since its panels are lighter than it (Andromeda's and GitHub Dark's are darker than their code).
 */
function standsOut(line: string, codeBg: string): boolean {
  const brightness = (color: string) => {
    const [red, green, blue] = channels(color);
    return 0.299 * red! + 0.587 * green! + 0.114 * blue!;
  };
  const towardText = isLightColor(codeBg)
    ? brightness(codeBg) - brightness(line)
    : brightness(line) - brightness(codeBg);
  return towardText >= 8;
}

/** Two `#rrggbbaa` colors' red, green and blue, as 0–255 */
function channels(color: string): number[] {
  return [1, 3, 5].map((offset) => parseInt(color.slice(offset, offset + 2), 16));
}

/** Whether two `#rrggbbaa` colors look the same, alpha aside */
function sameColor(a: string, b: string): boolean {
  const [ca, cb] = [channels(a), channels(b)];
  return ca.every((value, index) => Math.abs(value - cb[index]!) <= 4);
}

/** A `#rrggbbaa` color's HSL saturation, 0–1 */
function saturation(color: string): number {
  const [red, green, blue] = channels(color).map((value) => value / 255) as [number, number, number];
  const [max, min] = [Math.max(red, green, blue), Math.min(red, green, blue)];
  return max === min ? 0 : (max - min) / (1 - Math.abs(max + min - 1));
}
