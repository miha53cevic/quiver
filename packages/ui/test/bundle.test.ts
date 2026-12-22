// bundlePage's output is inlined into a page's <script> and <style>: nothing in it may end them early.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundlePage } from '../src/bundle.ts';

test('a bundled page can be inlined whole: no </script in its code, no </style in its css', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ui-bundle-'));
  writeFileSync(join(dir, 'page.css'), '.end::after { content: "</style>"; }\n');
  writeFileSync(
    join(dir, 'main.ts'),
    "import './page.css';\ndocument.title = '</script><b>' + String(Math.random());\n",
  );
  const { script, css } = await bundlePage(join(dir, 'main.ts'));
  assert.doesNotMatch(script, /<\/script/i);
  assert.match(script, /<\\\/script/, 'the same text, written <\\/');
  assert.doesNotMatch(css, /<\/style/i);
  assert.match(css, /\.end/);
});
