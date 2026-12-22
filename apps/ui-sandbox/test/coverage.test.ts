// The sandbox shows every primitive of @quiver/ui: a primitive file no section covers fails here, so a new one
// can't be added without a place to look at it.
import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { matching, SECTIONS } from '../src/page/sections/index.ts';

// the package's sources, wherever the install put them
const UI = dirname(createRequire(import.meta.url).resolve('@quiver/ui/Button.tsx'));
const SECTION_DIR = join(import.meta.dirname, '..', 'src', 'page', 'sections');

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );

test('every primitive file of @quiver/ui is covered by a section', () => {
  const primitives = readdirSync(UI).filter((name) => /^[A-Z].*\.tsx$/.test(name));
  assert.ok(primitives.length >= 30, `only ${primitives.length} primitives found in ${UI}`);
  const covered = new Set(SECTIONS.flatMap((section) => section.covers));
  assert.deepEqual(
    primitives.filter((name) => !covered.has(name)),
    [],
    "give it a section in src/page/sections/ and name it in that section's covers",
  );
});

test('a section covers only what the sections import', () => {
  const imported = new Set(
    walk(SECTION_DIR).flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/from '@quiver\/ui\/([^']+)'/g)].map((match) => match[1]),
    ),
  );
  const claimed = SECTIONS.flatMap((section) => section.covers).filter((name) => name !== 'styles/tokens.css');
  assert.deepEqual(
    claimed.filter((name) => !imported.has(name)),
    [],
  );
});

test('sections have their own ids, as anchors', () => {
  const ids = SECTIONS.map((section) => section.id);
  assert.deepEqual(
    ids.filter((id, index) => ids.indexOf(id) !== index),
    [],
  );
  assert.ok(ids.every((id) => /^g-[a-z-]+$/.test(id)));
});

test('the filter matches a title or a file a section covers', () => {
  assert.deepEqual(
    matching('swatch').map((section) => section.id),
    ['g-bars'],
  );
  assert.deepEqual(
    matching('  BUTTON ').map((section) => section.id),
    ['g-button', 'g-icon-button'],
  );
  assert.equal(matching('').length, SECTIONS.length);
  assert.deepEqual(matching('nothing like it'), []);
});
