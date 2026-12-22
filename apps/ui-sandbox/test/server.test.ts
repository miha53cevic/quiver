import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { openCommand, parseArgs, start, UsageError } from '../src/server.ts';

test('the arguments: a port, and whether to open the browser', () => {
  assert.deepEqual(parseArgs([]), { port: null, open: true });
  assert.deepEqual(parseArgs(['--port', '5000', '--no-open']), { port: 5000, open: false });
  assert.throws(() => parseArgs(['--port', 'x']), UsageError);
  assert.throws(() => parseArgs(['--port']), UsageError);
  assert.throws(() => parseArgs(['--open']), UsageError);
});

test("the browser opens with the system's own command, as an argument list", () => {
  assert.deepEqual(openCommand('darwin', 'http://127.0.0.1:4646/'), ['open', 'http://127.0.0.1:4646/']);
  assert.deepEqual(openCommand('linux', 'http://x/'), ['xdg-open', 'http://x/']);
  assert.deepEqual(openCommand('win32', 'http://x/'), ['explorer', 'http://x/']);
});

test('it serves the page on the loopback', async () => {
  const server = start(0);
  try {
    assert.equal(server.hostname, '127.0.0.1');
    const page = await (await fetch(server.url)).text();
    assert.match(page, /<title>ui-sandbox<\/title>/);
    assert.match(page, /<script[^>]+src="\/_bun\/client\//, 'the page, bundled');
  } finally {
    await server.stop(true);
  }
}, 30_000);

test('a taken port: the preferred one falls back to a free one, one asked for is an error', async () => {
  const holder = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response('') });
  try {
    const server = start(null, holder.port!);
    try {
      assert.notEqual(server.port, holder.port);
    } finally {
      await server.stop(true);
    }
    assert.throws(() => start(holder.port!));
  } finally {
    await holder.stop(true);
  }
}, 30_000);
