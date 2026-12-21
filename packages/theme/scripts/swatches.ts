// The suggested themes' swatches, as Shiki loads each theme and derive.ts reads it: what
// themes.json holds. Shiki is a dev dependency: only this, the generator and its test load it.
import { createHighlighter, type ThemeRegistration } from 'shiki';
import { swatchOf } from '../src/derive.ts';
import { SUGGESTED_THEMES, type ThemeSwatch } from '../src/theme.ts';
import andromedaItalic from '../src/vscode/andromeda-italic.json' with { type: 'json' };

/** The theme files the package ships, beside Shiki's: by the name the apps know them by */
const OWN_THEMES: Record<string, ThemeRegistration> = {
  'andromeda-italic': { ...(andromedaItalic as ThemeRegistration), name: 'andromeda-italic' },
};

export async function suggestedSwatches(): Promise<ThemeSwatch[]> {
  const themes = SUGGESTED_THEMES.map((name) => OWN_THEMES[name] ?? name);
  const highlighter = await createHighlighter({
    themes: themes as Parameters<typeof createHighlighter>[0]['themes'],
    langs: [],
  });
  try {
    return SUGGESTED_THEMES.map((name) => swatchOf(highlighter.getTheme(name)));
  } finally {
    highlighter.dispose();
  }
}
