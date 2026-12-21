// A theme's workbench colors, as VS Code takes them, and the CSS properties the page reads them from
// (tokens.css). Shared by lens's server and every app's pages, so no Shiki here: derive.ts reads the
// colors out of a loaded theme.

/** `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa` as lowercase `#rrggbbaa`; null for anything else (a word, an rgb(), nothing). */
export function hexColor(color: string | null | undefined): string | null {
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color ?? '')?.[1];
  if (!hex) return null;
  const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
  return '#' + (full.length === 6 ? full + 'ff' : full).toLowerCase();
}

/** The theme's `diffEditor.*` colors as `#rrggbbaa`, alpha kept; null where it sets none (VS Code's default shows). */
export interface DiffColors {
  /** Over a whole added line, and over a replaced line's changed words */
  addText: string | null;
  delText: string | null;
  /** Under every added (removed) row */
  addLine: string | null;
  delLine: string | null;
}

/** Each CSS property and its value; null: the property is unset and tokens.css's default rules. */
export function diffColorProperties(diff: DiffColors | null): [string, string | null][] {
  return [
    ['--diff-add-text-src', diff?.addText ?? null],
    ['--diff-del-text-src', diff?.delText ?? null],
    ['--diff-add-line-src', diff?.addLine ?? null],
    ['--diff-del-line-src', diff?.delLine ?? null],
  ];
}

/**
 * The chrome's tokens a theme paints, and the VS Code key each is read from. tokens.css reads each as
 * `--<token>-src`, its own mix where that's unset.
 */
export const CHROME_KEYS = {
  bg: 'sideBar.background',
  raised: 'editorWidget.background',
  'selected-bg': 'list.activeSelectionBackground',
  'hover-bg': 'list.hoverBackground',
  shadow: 'widget.shadow',
  line: 'panel.border',
  muted: 'descriptionForeground',
  focus: 'focusBorder',
  danger: 'editorError.foreground',
  risk: 'editorWarning.foreground',
  mod: 'gitDecoration.modifiedResourceForeground',
} as const;

export type ChromeToken = keyof typeof CHROME_KEYS;

/** The theme's colors for the chrome as `#rrggbbaa`; null where it sets none, or one the page can't use (derive.ts's `chromeColorsOf`). */
export type ChromeColors = Record<ChromeToken, string | null>;

/** Each CSS property and its value; null: the property is unset and tokens.css's mix rules. */
export function chromeColorProperties(chrome: ChromeColors | null): [string, string | null][] {
  return (Object.keys(CHROME_KEYS) as ChromeToken[]).map((token) => [`--${token}-src`, chrome?.[token] ?? null]);
}
