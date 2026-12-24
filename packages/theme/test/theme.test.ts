import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { CHROME_KEYS, chromeColorProperties, diffColorProperties, hexColor } from '../src/colors.ts';
import { accentOf, chromeColorsOf, diffColorsOf, type LoadedTheme } from '../src/derive.ts';
import {
  DEFAULT_THEME,
  SUGGESTED_THEMES,
  THEMES,
  isLightColor,
  isThemeName,
  rootAttributes,
  themeAttrs,
  themeNamed,
} from '../src/theme.ts';

test('the themes are the suggested ones, in order, the default among them', () => {
  assert.deepEqual(
    THEMES.map((theme) => theme.name),
    SUGGESTED_THEMES,
  );
  assert.ok(isThemeName(DEFAULT_THEME));
  for (const theme of THEMES) {
    assert.match(theme.bg, /^#[0-9a-f]{3,8}$/i, theme.name);
    assert.match(theme.fg, /^#[0-9a-f]{3,8}$/i, theme.name);
  }
});

test('an unknown name paints the default', () => {
  assert.equal(themeNamed('no-such-theme').name, DEFAULT_THEME);
  assert.equal(isThemeName('no-such-theme'), false);
});

test("a background's lightness, in every hex form a theme reports", () => {
  for (const light of ['#fff', '#ffff', '#ffffff', '#ffffffff', ' #F6F8FA '])
    assert.equal(isLightColor(light), true, light);
  for (const dark of ['#000', '#1e1e1e', '#1e1e1eff', '', 'white', '#12345'])
    assert.equal(isLightColor(dark), false, dark);
});

test('painting a theme sets its appearance, its colors and every chrome property, unset where it has none', () => {
  const theme = { name: 't', bg: '#ffffff', fg: '#111111', accent: '#0969da', chrome: null };
  const { appearance, properties } = themeAttrs(theme);
  assert.equal(appearance, 'light');
  assert.deepEqual(properties.slice(0, 3), [
    ['--code-fg', '#111111'],
    ['--code-bg', '#ffffff'],
    ['--theme-accent', '#0969da'],
  ]);
  assert.deepEqual(
    properties.slice(3).map(([name]) => name),
    Object.keys(CHROME_KEYS).map((token) => `--${token}-src`),
  );
  assert.ok(properties.slice(3).every(([, value]) => value === null));
});

test('the chrome and diff properties carry the colors a theme sets', () => {
  const chrome = Object.fromEntries(Object.keys(CHROME_KEYS).map((token) => [token, null])) as Parameters<
    typeof chromeColorProperties
  >[0] &
    object;
  assert.deepEqual(chromeColorProperties({ ...chrome, background: '#101010ff' })[0], ['--background-src', '#101010ff']);
  assert.deepEqual(diffColorProperties({ addText: '#00ff0033', delText: null, addLine: null, delLine: null })[0], [
    '--diff-add-text-src',
    '#00ff0033',
  ]);
  assert.ok(diffColorProperties(null).every(([, value]) => value === null));
});

test('a hex color in every form, as #rrggbbaa; anything else is null', () => {
  assert.equal(hexColor('#ABC'), '#aabbccff');
  assert.equal(hexColor('#abcd'), '#aabbccdd');
  assert.equal(hexColor('#112233'), '#112233ff');
  assert.equal(hexColor('#11223344'), '#11223344');
  for (const other of ['white', '#12345', '', null, undefined, ' #fff'])
    assert.equal(hexColor(other), null, String(other));
});

test('the diff colors paint only when the paint carries them, before the chrome', () => {
  const theme = { bg: '#000000', fg: '#ffffff', accent: '#ff0000', chrome: null };
  assert.ok(!themeAttrs(theme).properties.some(([name]) => name.startsWith('--diff-')));
  const names = themeAttrs({ ...theme, diff: null }).properties.map(([name]) => name);
  assert.equal(names[3], '--diff-add-text-src');
  assert.equal(names[7], '--background-src');
});

test("a served page's <html> attributes carry only plain hex colors, escaped, then the extra style", () => {
  const light = { bg: '#ffffff', fg: '#24292e', accent: '#6f42c1', chrome: null };
  assert.equal(
    rootAttributes(light),
    ' data-appearance="light" style="--code-fg:#24292e;--code-bg:#ffffff;--theme-accent:#6f42c1"',
  );
  assert.equal(rootAttributes({ ...light, accent: 'red;background:url(x)"><script>' }), '', 'nothing for a bad color');
  assert.match(rootAttributes(light, ';zoom:1.25'), /--theme-accent:#6f42c1;zoom:1\.25"$/);
  assert.match(rootAttributes(light, ';content:"x"'), /&quot;x&quot;"$/, 'the extra style is escaped');
  const diff = { addText: '#00ff0033', delText: 'green', addLine: null, delLine: null };
  const written = rootAttributes({ ...light, diff });
  assert.match(written, /;--diff-add-text-src:#00ff0033"/);
  assert.doesNotMatch(written, /green/, 'a color that is not hex is left out');
});

const loaded = (theme: Partial<LoadedTheme>): LoadedTheme => ({
  name: 't',
  fg: '#cccccc',
  bg: '#1e1e1e',
  settings: [],
  ...theme,
});

test("the accent is the most specific rule's color for a function name, else the foreground", () => {
  const settings = [
    { scope: 'entity.name', settings: { foreground: '#111111' } },
    { scope: 'entity.name.function, support.function', settings: { foreground: '#222222' } },
    { scope: 'source entity.name.function', settings: { foreground: '#333333' } },
  ];
  assert.equal(accentOf(loaded({ settings })), '#222222');
  assert.equal(
    accentOf(loaded({ settings: [{ scope: ['keyword'], settings: { foreground: '#444444' } }] })),
    '#444444',
  );
  assert.equal(accentOf(loaded({})), '#cccccc');
});

test("the diff colors are the theme's diffEditor ones; null when it sets none", () => {
  assert.equal(diffColorsOf(loaded({})), null);
  assert.deepEqual(diffColorsOf(loaded({ colors: { 'diffEditor.insertedTextBackground': '#0f03' } })), {
    addText: '#00ff0033',
    delText: null,
    addLine: null,
    delLine: null,
  });
});

test("the chrome leaves out a surface like the code's, a sunk line and a grey focus ring", () => {
  const chrome = chromeColorsOf(
    loaded({
      colors: {
        'sideBar.background': '#1e1e1e',
        'editorWidget.background': '#252526',
        'panel.border': '#101010',
        focusBorder: '#808080',
        'editorError.foreground': '#f14c4c',
      },
    }),
  )!;
  assert.equal(chrome.background, null, 'the same as the code');
  assert.equal(chrome.popover, '#252526ff');
  assert.equal(chrome.border, null, 'darker than a dark code background: it would sink');
  assert.equal(chrome.ring, null, 'grey');
  assert.equal(chrome.destructive, '#f14c4cff');
  assert.equal(chromeColorsOf(loaded({})), null);
});
