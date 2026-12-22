// Finding a tool where a desktop app's short PATH can't, the editors' commands, and gh run with a fake.

import { test } from 'bun:test';
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { findBinary, installerDirs, pathKey, viaShell } from '../src/bin.ts';
import { editorCommand, openInEditor } from '../src/editors.ts';
import { findGh, runGh } from '../src/gh.ts';

const temp = () => realpathSync(mkdtempSync(join(tmpdir(), 'quiver-tools-')));
const executable = (file: string, text = '#!/bin/sh\n') => {
  writeFileSync(file, text);
  chmodSync(file, 0o755);
};

test('findBinary: the PATH first, then where installers put it; a folder of that name is no binary', () => {
  const [onPath, installed] = [temp(), temp()];
  executable(join(onPath, 'tool'));
  executable(join(installed, 'tool'));
  executable(join(installed, 'other'));
  mkdirSync(join(onPath, 'dir-tool'));
  assert.equal(findBinary(['tool'], [installed], { PATH: onPath }), join(onPath, 'tool'));
  assert.equal(
    findBinary(['other'], [installed], { Path: onPath + delimiter }),
    join(installed, 'other'),
    'Windows spells it Path',
  );
  assert.equal(findBinary(['dir-tool', 'missing'], [installed], { PATH: onPath }), null);
  assert.equal(pathKey({ Path: 'x' }), 'Path');
  assert.equal(pathKey({}), 'PATH');
});

test("installerDirs: a Mac's or Linux's usual folders, the system's too; only the home folder on Windows", () => {
  assert.deepEqual(installerDirs('darwin', '/h'), ['/h/.local/bin', '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']);
  assert.deepEqual(installerDirs('win32', '/h'), [join('/h', '.local', 'bin')]);
});

test('viaShell: a .cmd through cmd, anything else as it is', () => {
  assert.deepEqual(viaShell('C:\\x\\code.cmd', ['a'], 'win32'), ['cmd.exe', ['/d', '/c', 'C:\\x\\code.cmd', 'a']]);
  assert.deepEqual(viaShell('C:\\x\\gh.exe', ['a'], 'win32'), ['C:\\x\\gh.exe', ['a']]);
  assert.deepEqual(viaShell('/x/code.cmd', ['a'], 'darwin'), ['/x/code.cmd', ['a']]);
});

test("editorCommand: the editor's CLI from the PATH, a folder, a file at its line", () => {
  const dir = temp();
  executable(join(dir, 'code'));
  executable(join(dir, 'zed'));
  const at = { env: { PATH: dir }, platform: 'linux' as const, home: dir };
  assert.deepEqual(editorCommand('vscode', { paths: ['/r/a.ts'], line: 3 }, at), [
    join(dir, 'code'),
    ['--goto', '/r/a.ts:3'],
  ]);
  assert.deepEqual(editorCommand('zed', { paths: ['/r/a.ts'], line: 3 }, at), [join(dir, 'zed'), ['/r/a.ts:3']]);
  assert.deepEqual(editorCommand('vscode', { paths: ['/r', '/r/a.ts'] }, at), [join(dir, 'code'), ['/r', '/r/a.ts']]);
  assert.deepEqual(editorCommand('vscode', { paths: ['/r', '/r/a.ts'], line: 9 }, at)?.[1], [
    '/r',
    '--goto',
    '/r/a.ts:9',
  ]);
  // Windows looks nowhere outside the home folder: nothing on this machine is found by chance
  assert.equal(
    editorCommand('cursor', { paths: ['C:\\r\\a.ts'] }, { env: { Path: dir }, platform: 'win32', home: dir }),
    null,
  );
});

test("editorCommand: a .cmd runs through cmd; when the CLI isn't on the PATH, the one inside the app", () => {
  const dir = temp();
  writeFileSync(join(dir, 'code.cmd'), '');
  const target = { paths: ['C:\\r\\a.ts'], line: 2 };
  assert.deepEqual(editorCommand('vscode', target, { env: { Path: dir }, platform: 'win32', home: temp() }), [
    'cmd.exe',
    ['/d', '/c', join(dir, 'code.cmd'), '--goto', 'C:\\r\\a.ts:2'],
  ]);
  const home = temp();
  const bin = join(home, 'AppData', 'Local', 'Programs', 'Microsoft VS Code', 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'code.cmd'), '');
  assert.equal(
    editorCommand('vscode', target, { env: { Path: '' }, platform: 'win32', home })?.[1][2],
    join(bin, 'code.cmd'),
  );
  const mac = temp();
  const zed = join(mac, 'Applications', 'Zed.app', 'Contents', 'MacOS');
  mkdirSync(zed, { recursive: true });
  executable(join(zed, 'cli'));
  assert.deepEqual(editorCommand('zed', { paths: ['/r'] }, { env: { PATH: '' }, platform: 'darwin', home: mac }), [
    join(zed, 'cli'),
    ['/r'],
  ]);
});

test('openInEditor: runs the CLI with the editor and what to open; one that is missing says so', async () => {
  const dir = temp();
  const log = join(dir, 'args');
  executable(join(dir, 'fake-editor'), `#!/bin/sh\necho "$@" > '${log}'\n`);
  await openInEditor('vscode', { paths: ['/r/a.ts'], line: 7 }, { fake: join(dir, 'fake-editor') });
  for (let tries = 0; tries < 50 && !readFileSync(log, { flag: 'a+' }).length; tries++) await Bun.sleep(20);
  assert.equal(readFileSync(log, 'utf8').trim(), 'vscode --goto /r/a.ts:7');
  await assert.rejects(
    openInEditor('zed', { paths: ['/r'] }, { fake: join(dir, 'missing') }),
    /Zed couldn't be started/,
  );
  await assert.rejects(
    openInEditor('zed', { paths: ['/r'] }, { env: { PATH: '' }, platform: 'linux', home: dir }),
    /Zed's `zed` command isn't installed or on the PATH/,
  );
});

test('runGh: the fake gh with no prompts; its exit code; null when there is none or it hangs', async () => {
  const dir = temp();
  const gh = join(dir, 'gh');
  executable(
    gh,
    '#!/bin/sh\nif [ "$1" = fail ]; then exit 4; fi\nif [ "$1" = hang ]; then sleep 5; fi\necho "$GH_PROMPT_DISABLED $NO_COLOR $*"\n',
  );
  assert.equal(findGh(gh), gh);
  assert.deepEqual(await runGh(['pr', 'list'], { path: gh, timeout: 2000 }), { stdout: '1 1 pr list\n', code: 0 });
  assert.deepEqual(await runGh(['fail'], { path: gh, timeout: 2000 }), { stdout: '', code: 4 });
  assert.deepEqual(await runGh(['hang'], { path: gh, timeout: 100 }), { stdout: '', code: null });
  assert.deepEqual(await runGh(['x'], { path: null, timeout: 100 }), { stdout: '', code: null });
});
