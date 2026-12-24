// The design system's rules that a reading of the sources can hold, for every app's tests and the package's own:
// a stylesheet or a class takes its colors and timings from styles/tokens.css, and its type sizes, spaces, radii,
// shadows and layers from Tailwind's scales (styles/tailwind.css), and writes none of its own. shadcn's components
// (src/shadcn, styles/shadcn.css) are vendored as its CLI writes them, so these rules don't read them. Node-only (it reads files): the one module pages never import.
//
// An app's test reads its page folders once (readDesign), then turns each rule into a test:
//   for (const [rule, broken] of Object.entries(designFailures(design))) test(rule, () => assert.deepEqual(broken, []));

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const STYLES = join(import.meta.dirname, 'styles');
/** The one place a token is set, and shadcn's own sheet: the stylesheets these rules leave alone */
const TOKENS = join(STYLES, 'tokens.css');
const VENDORED = join(STYLES, 'shadcn.css');

interface Declaration {
  where: string;
  property: string;
  value: string;
}

interface ClassName {
  where: string;
  name: string;
}

/** What an app's (or the package's) pages are written in, read once. Paths are `/`-separated, from `root`. */
export interface Design {
  root: string;
  /** Every stylesheet under the folders */
  stylesheets: string[];
  /** Every `property: value` of them, and of @quiver/ui's stylesheets but its tokens, which every page wears */
  declarations: Declaration[];
  /** Every .ts / .tsx file under the folders that draws (`skip` left out) */
  sources: string[];
  /** Every class written in those sources' class strings */
  classes: ClassName[];
}

interface DesignFolders {
  /** The app's (or package's) root: a failure names its files from here */
  root: string;
  /** The folders its pages are written in, from `root` (lens: src/ui, src/viewer, src/desktop) */
  folders: string[];
  /** A file under them that draws nothing (lens's main process), from `root` */
  skip?: (file: string) => boolean;
}

const posix = (root: string, path: string) => relative(root, path).split(sep).join('/');

function walk(dir: string, keep: (name: string) => boolean): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path, keep);
    return keep(name) ? [path] : [];
  });
}

/** Every `property: value` of a stylesheet, comments left out. */
function declarationsOf(root: string, path: string): Declaration[] {
  const file = posix(root, path);
  // a comment keeps its line breaks, so the line numbers still point at the file
  const source = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  const found: Declaration[] = [];
  // the closing ; is left for the next declaration to start from
  const pattern = /(?:^|[;{}])\s*(-{0,2}[a-z][a-z-]*)\s*:\s*([^;{}]+)(?=;)/g;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    const line = source.slice(0, match.index + match[0].indexOf(match[1])).split('\n').length;
    found.push({ where: `${file}:${line}`, property: match[1], value: match[2].replace(/\s+/g, ' ').trim() });
  }
  return found;
}

/** Every class written in a class string: a className, the arguments of cn / clsx, an UPPER_CASE constant's text. */
function classesOf(root: string, path: string): ClassName[] {
  const where = posix(root, path);
  const source = readFileSync(path, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$|\s\/\/ .*$|Record<[^>]*>/gm, '');
  const literal = /"([^"\n]*)"|'([^'\n]*)'/g;
  const blocks = [
    ...source.matchAll(/className=(?:'[^'\n]*'|"[^"\n]*")/g),
    // a choice between classes, and classes in generated HTML
    ...source.matchAll(/className=\{[^{}]*\}/g),
    ...source.matchAll(/\bclass="[^"'\n]*"/g),
    ...source.matchAll(/\b(?:cn|clsx)\((?:[^()]|\([^()]*\))*\)/g),
    // only constants of class strings: the name says what they are for
    ...source.matchAll(
      /^(?:export )?const (?:(?:[A-Z_]*_)?(?:ROW|BUTTON|TAG|TONED|(?<!CODE_)MENU|ITEM|DANGER|BOX|RADIO|MARK|INLINE|BLOCK|CARET|DISCLOSURE|COMMAND|LIST|NOTE|DIALOG|MOTION|FLOAT|BODY|SIZES|VARIANTS|HEIGHTS|TRIGGER|STEP|STEPS|HEADS|TONES|DOTS|SLOT))\b[^=\n]*=\s*(?:'[^'\n]*'|"[^"\n]*"|\{[^}]*\});/gm,
    ),
  ];
  const found: ClassName[] = [];
  for (const [block] of blocks) {
    // a string compared with something is a value, not a class
    for (const match of block.replace(/[=!]== (?:'[^']*'|"[^"]*")/g, '').matchAll(literal)) {
      for (const name of (match[1] ?? match[2]).split(/\s+/))
        if (name && !/^[A-Z]$/.test(name)) found.push({ where, name });
    }
  }
  return found;
}

/** Reads the stylesheets and class strings of an app's page folders (and @quiver/ui's stylesheets). */
export function readDesign({ root, folders, skip = () => false }: DesignFolders): Design {
  const dirs = folders.map((folder) => join(root, folder));
  const stylesheets = dirs.flatMap((dir) => walk(dir, (name) => name.endsWith('.css')));
  const shared = walk(STYLES, (name) => name.endsWith('.css')).filter((path) => path !== TOKENS && path !== VENDORED);
  const sources = dirs
    .flatMap((dir) => walk(dir, (name) => /\.tsx?$/.test(name)))
    .filter((path) => !skip(posix(root, path)));
  return {
    root,
    stylesheets: stylesheets.map((path) => posix(root, path)).sort(),
    declarations: [
      ...new Set([...stylesheets.filter((path) => path !== TOKENS && path !== VENDORED), ...shared]),
    ].flatMap((path) => declarationsOf(root, path)),
    sources: sources.map((path) => posix(root, path)),
    classes: sources.flatMap((path) => classesOf(root, path)),
  };
}

/**
 * The tokens Tailwind's scales and shadcn's names replaced: a reference to one reads as nothing. --muted and --accent
 * are shadcn's now (a fill, and the hover), so they can't be told from their old use here.
 */
const RETIRED =
  /--(?:accent-soft|bg|text|surface|surface-2|raised|line|line-strong|hover-bg|focus|field-focus|danger|accent-fg|space-\d|text-(?:2xs|md)|control-h(?:-[a-z]+)?|z-[a-z]+|elev-\d|disabled|tip-delay|selected-bg|selected-ring|skeleton|skeleton-glint)(?![\w-])/;

/** Tailwind's layers: a stacked part takes one of them (shadcn's popups are z-50) */
const LAYERS = ['auto', '0', '10', '20', '30', '40', '50'];

/**
 * Each rule, as a test's name, with what breaks it: `file:line  property: value` for a stylesheet, `file: class`
 * for a class string. Empty lists pass.
 */
export function designFailures({ declarations, classes }: Design): Record<string, string[]> {
  const broken = (isBroken: (declaration: Declaration) => boolean) =>
    declarations.filter(isBroken).map(({ where, property, value }) => `${where}  ${property}: ${value}`);
  const offenders = (bad: (name: string) => boolean) => [
    ...new Set(classes.filter(({ name }) => bad(name)).map(({ where, name }) => where + ': ' + name)),
  ];
  return {
    // a mask's colors are only its alpha (floorplan's orbit ring)
    'no stylesheet writes a color of its own': broken(
      ({ property, value }) =>
        !/^mask(?:-image)?$/.test(property) && /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\(/i.test(value),
    ),
    'font sizes come from the type scale (var(--text-*))': broken(({ property, value }) => {
      if (property === 'font-size') return /\d(?:px|rem|em|pt)\b/.test(value);
      // in the shorthand the size is what comes before the line height or the family
      if (property === 'font') return /\d(?:px|rem|em|pt)\b/.test(value.split('/')[0]);
      return false;
    }),
    'padding, margins and gaps are on the spacing scale (calc(var(--spacing) * n))': broken(({ property, value }) => {
      if (!/^(?:padding|margin)(?:-(?:top|right|bottom|left|inline|block))?$|^(?:row-|column-)?gap$/.test(property))
        return false;
      // where the system's own buttons sit is the system's number
      if (value.includes('env(')) return false;
      return [...value.matchAll(/(-?[0-9.]+)px/g)].some(([, px]) => Number(px) % 4 !== 0);
    }),
    'corners come from the radius scale': broken(
      // Tailwind's rounded-full is calc(infinity * 1px)
      ({ property, value }) => /radius$/.test(property) && /\d(?:px|%)/.test(value.replace('calc(infinity * 1px)', '')),
    ),
    'layers and lifts come from the tokens': broken(({ property, value }) => {
      if (property === 'z-index') return !LAYERS.includes(value);
      // a ring or an inset line is drawn with box-shadow too: only the page's shadow is an elevation
      if (property === 'box-shadow') return value.includes('var(--shadow)');
      return false;
    }),
    // a display title may be drawn tighter (a negative spacing), and what sits in a label in capitals may undo its
    // spacing (0); anything spaced out is .eyebrow's
    'a label in capitals is spaced by the token': broken(
      ({ property, value }) =>
        property === 'letter-spacing' &&
        !value.startsWith('-') &&
        !['0', 'normal', 'var(--tracking-caps)'].includes(value),
    ),
    'a tinted border takes its strength from the tokens': broken(
      ({ property, value }) => /^border(?:-[a-z]+)*$/.test(property) && /color-mix\([^)]*\) [0-9.]+%/.test(value),
    ),
    "a size by the window's is --screen-w or --screen-h, which the UI's zoom doesn't stretch": [
      ...broken(({ value }) => /\d(?:d|s|l)?(?:vh|vw|vmin|vmax)\b/.test(value)),
      ...offenders((name) => /\b\d*v[wh]\b|(?:^|:)(?:min-|max-)?[wh]-screen$/.test(name)),
    ],
    // a delay is a wait, not a motion (the 150 ms before a loading screen shows): it may be its own
    'transitions take their timing from the motion tokens': [
      ...broken(
        ({ property, value }) =>
          /^transition(-duration|-timing-function)?$/.test(property) &&
          /\d(m?s)\b|cubic-bezier|\bease\b|ease-(in|out)\b|linear/.test(value),
      ),
      ...offenders((name) => {
        const match = /\[transition:([^\]]*)\]/.exec(name);
        return match !== null && /\d+m?s/.test(match[1]);
      }),
    ],
    // a disabled control is dimmed as shadcn's are, by half; a variant before `disabled:` is something else dimmed
    // (lens's binary file row), and opacity-100 takes a dimming back
    'a disabled look is opacity-50': offenders((name) =>
      /^(?:not-)?(?:disabled|data-disabled|aria-disabled|has-\[[^\]]*:disabled\]):opacity-(?!100$|50$)/.test(name),
    ),
    'the retired tokens stay retired': [
      ...broken(({ value }) => RETIRED.test(value)),
      ...offenders((name) => RETIRED.test(name)),
    ],
    'no class writes a color of its own': offenders((name) => /\[[^\]]*#[0-9a-f]{3,8}\b/i.test(name)),
    'no class writes a font size off the type scale': offenders((name) => /(^|:)text-\[\d/.test(name)),
    'no class writes a corner off the radius scale': offenders((name) =>
      /(^|:)rounded(-[a-z]+)?-\[\d+(px|rem)\]/.test(name),
    ),
    'no class writes a layer off the scale': offenders((name) => /(^|:)z-[[(]/.test(name)),
    'no class writes a padding, margin or gap off the spacing scale': offenders((name) =>
      /(?:^|:)-?(?:p|m|gap|space)[a-z]?(?:-[xy])?-\[-?[\d.]+(?:px|rem)\]/.test(name),
    ),
    // a tint over what's under it is the theme's tone utilities (`[--tone:…]` with bg-tone-tint, border-tone-line):
    // mixed by hand, its strength drifts from every other tint's
    'a tint over transparent is --tone with the tone utilities': offenders((name) =>
      /color-mix\(in_oklab,.*_var\(--tint(?:-[a-z]+)*\),transparent\)/.test(name),
    ),
    // Tailwind writes bg-[gradient(…),color] as a background-image, where a color is invalid: no background at all
    'a gradient over a color is [background:…], not bg-[…]': offenders((name) =>
      /(?:^|:)bg-\[(?:linear|radial|conic)-gradient\(.*\),var\(--[^()]*\)\]$/.test(name),
    ),
  };
}

/**
 * The classes that give no CSS in `css` (the app's pages, bundled): a typo or a step off the scales would otherwise
 * do nothing, silently.
 */
export function missingCss({ classes }: Design, css: string): string[] {
  const escaped = (name: string) => '.' + name.replace(/[^a-zA-Z0-9_-]/g, (char) => '\\' + char);
  // a group's name and a container's mark what other classes read; content-[…] holds a character the bundler writes as it is
  const isGroup = (name: string) => /^group\/|^@container\/|content-\[/.test(name);
  return [
    ...new Set(
      classes
        .filter(({ name }) => !isGroup(name) && !css.includes(escaped(name)))
        .map(({ where, name }) => where + ': ' + name),
    ),
  ];
}

/** The data-parts a selector names that nothing draws (the app's own sources, or @quiver/ui's): it silently does nothing. */
export function undrawnParts({ root, stylesheets, sources }: Design): string[] {
  const own = [...stylesheets, ...sources].map((file) => readFileSync(join(root, file), 'utf8'));
  const shared = walk(import.meta.dirname, (name) => /\.(tsx?|css)$/.test(name)).map((path) =>
    readFileSync(path, 'utf8'),
  );
  const text = [...own, ...shared].join('\n');
  const named = [...text.matchAll(/\[data-part=["']?([a-z][a-z-]*)/g)].map((match) => match[1]);
  const drawn = new Set([
    ...[...text.matchAll(/data-part(?:=|': |": )(?:\{)?["'`]([a-z][a-z-]*)/g)].map((match) => match[1]),
    // a choice between parts: data-part={current ? 'frame' : 'frame-behind'}
    ...[...text.matchAll(/data-part=\{[^{}]*\}/g)].flatMap(([choice]) =>
      [...choice.matchAll(/["'`]([a-z][a-z-]*)["'`]/g)].map((match) => match[1]),
    ),
  ]);
  return [...new Set(named)].filter((part) => !drawn.has(part)).sort();
}

/**
 * The page elements with a native `title` (`file:line`): a tooltip is the page's own (spread tipAttrs). A frame's
 * title is its accessible name, so it may have one; so may the files `exempt` lets off (lens's tab strip page).
 */
export function nativeTitles({ root, sources }: Design, exempt = (_file: string) => false): string[] {
  return sources
    .filter((file) => !exempt(file))
    .flatMap((file) => {
      const source = readFileSync(join(root, file), 'utf8').split('\n');
      return source.flatMap((line, at) => {
        if (!/\stitle=[{'"]/.test(line)) return [];
        // the element the attribute is on: the nearest tag opened on this line or above it
        const tag = source
          .slice(0, at + 1)
          .join('\n')
          .match(/<([A-Za-z][\w.]*)[^<]*$/)?.[1];
        return tag && /^[a-z]/.test(tag) && tag !== 'iframe' ? [`${file}:${at + 1}`] : [];
      });
    });
}
