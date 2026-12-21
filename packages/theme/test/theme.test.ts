import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { CHROME_KEYS, chromeColorProperties, diffColorProperties } from '../src/colors.ts';
import { DEFAULT_THEME, THEMES, isLightColor, isThemeName, themeAttrs, themeNamed } from '../src/theme.ts';

test("the themes are lens's suggested ones, the default among them", () => {
  assert.ok(THEMES.length > 0);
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
  assert.deepEqual(chromeColorProperties({ ...chrome, bg: '#101010ff' })[0], ['--bg-src', '#101010ff']);
  assert.deepEqual(diffColorProperties({ addText: '#00ff0033', delText: null, addLine: null, delLine: null })[0], [
    '--diff-add-text-src',
    '#00ff0033',
  ]);
  assert.ok(diffColorProperties(null).every(([, value]) => value === null));
});
