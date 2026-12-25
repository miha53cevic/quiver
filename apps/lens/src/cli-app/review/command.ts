import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { loadConfig } from '../config.ts';
import { loadDiff, collectUnits, commitLog } from './collect.ts';
import { prepareBundle, prepareCommand } from './bundle.ts';
import { hasUnits, validateResult } from './validate.ts';
import { checkoutFirst, reviewKey, readStored, writeStored, unitSetHash, wholeDiffLeft, type Bundle } from './store.ts';
import { relPath } from '../paths.ts';
import { buildPreviewsOn, pseudocodeOn, readerInstructions } from './settings.ts';
import { writeAssets } from './previews.ts';
import { recordSubmit } from './progress.ts';

/** `lens review prepare|submit` — the agent's side of review mode. */
export async function runReview(rest: string[], cwd: string): Promise<void> {
  const [sub, ...args] = rest;
  if (sub === 'prepare') {
    let command: 'diff' | 'pr' = 'diff';
    if (args[0] === 'pr') {
      command = 'pr';
      args.shift();
    } else if (args[0] === 'diff') args.shift();
    if (command === 'pr' && args.length !== 1)
      throw new Error('review prepare pr takes one argument — a PR URL or number');
    const checkout = checkoutFirst(cwd, command, args);
    if (checkout?.worktree) {
      throw new Error(
        `this diff ends at ${checkout.branch}, which is checked out in ${checkout.worktree.root}: ` +
          `a review is written from the code on disk there. Prepare it in that worktree`,
      );
    }
    if (checkout) {
      throw new Error(
        `this diff ends at ${checkout.branch}, which isn't checked out: a review is written from the code on disk. ` +
          `Run \`git checkout ${checkout.branch}\`, then prepare again`,
      );
    }
    const config = loadConfig(cwd);
    const diff = await loadDiff(command, args, cwd, config);
    const units = await collectUnits(diff, config, cwd);
    if (units.length === 0) {
      console.log('lens: nothing to review — this diff has no changed text files');
      return;
    }
    const key = reviewKey(diff.root, command, args);
    const result = prepareBundle({
      root: diff.root,
      cwd,
      key,
      command,
      args,
      label: diff.label,
      commits: commitLog(diff.diffArgs, cwd),
      units,
      sources: new Map([...diff.sources].map(([abs, src]) => [relPath(diff.root, abs), src])),
      drawings: buildPreviewsOn(config),
      pseudocode: pseudocodeOn(config),
      instructions: readerInstructions(),
    });
    console.log(result.instructions);
    return;
  }
  if (sub === 'submit') {
    const target = args[0];
    if (!target) throw new Error('review submit needs the bundle folder (or its result.json)');
    const abs = resolve(cwd, target);
    // By what's on disk, not the name: a key can end in ".json" (`prepare -- package.json`).
    const isDir = existsSync(abs) && statSync(abs).isDirectory();
    const dir = isDir ? abs : dirname(abs);
    const resultFile = isDir ? join(dir, 'result.json') : abs;
    const bundlePath = join(dir, 'bundle.json');
    if (!existsSync(bundlePath))
      throw new Error(`no bundle.json in ${relPath(cwd, dir)} — run \`lens review prepare\` first`);
    if (!existsSync(resultFile)) throw new Error(`no ${relPath(cwd, resultFile)} — write the result there first`);
    const bundle = JSON.parse(readFileSync(bundlePath, 'utf8')) as Bundle;
    let result: unknown;
    try {
      result = JSON.parse(readFileSync(resultFile, 'utf8'));
    } catch (err) {
      throw new Error(`${relPath(cwd, resultFile)} is not valid JSON: ${(err as Error).message}`);
    }
    // <root>/.lens/review/<key>
    const root = resolve(dir, '..', '..', '..');
    const outcome = validateResult(bundle, result, root, readStored(root, bundle.key));
    writeStored(root, bundle.key, outcome.stored);
    writeAssets(root, bundle.key, outcome.stored, outcome.assets);
    const missing = bundle.units.filter(
      (u) => !outcome.stored.units[u.id] || outcome.stored.units[u.id].hash !== u.hash,
    );
    console.log(
      `lens: accepted ${outcome.accepted.length} unit${outcome.accepted.length === 1 ? '' : 's'}` +
        (outcome.acceptedOverview ? ', the overview' : '') +
        (outcome.acceptedPreviews
          ? `, ${outcome.acceptedPreviews} preview${outcome.acceptedPreviews === 1 ? '' : 's'}`
          : '') +
        (outcome.acceptedSequences
          ? `, ${outcome.acceptedSequences} sequence${outcome.acceptedSequences === 1 ? '' : 's'}`
          : '') +
        (outcome.acceptedPseudocode
          ? `, ${outcome.acceptedPseudocode} algorithm${outcome.acceptedPseudocode === 1 ? '' : 's'}`
          : ''),
    );
    if (outcome.dropped.length > 0) {
      console.log(
        `\nrejected ${outcome.dropped.length} — fix these entries in ${basename(resultFile)} and submit again:`,
      );
      for (const d of outcome.dropped) console.log(`  - ${d}`);
    }
    if (missing.length > 0) {
      console.log(`\n${missing.length} unit${missing.length === 1 ? ' has' : 's have'} no review yet:`);
      for (const u of missing.slice(0, 20)) console.log(`  - ${u.id}`);
      if (missing.length > 20) console.log(`  - … and ${missing.length - 20} more`);
    }
    if (outcome.pseudocodeAdvice.length > 0) {
      console.log(`\nthe pseudocode reads wrong in places — worth a look:`);
      for (const line of outcome.pseudocodeAdvice) console.log(`  - ${line}`);
    }
    const undrawn = !!bundle.drawings && outcome.stored.drawn !== unitSetHash(bundle.units);
    if (missing.length === 0 && wholeDiffLeft(bundle, outcome.stored)) {
      const what = undrawn ? 'the overview and the drawings' : 'the whole-diff work';
      console.log(`\nevery unit is reviewed — run \`${prepareCommand(bundle)}\` for the final pass (${what})`);
    }
    // what was printed above as "fix these" (not the advice, which is only worth a look): the viewer
    // keeps showing the run until a submit asks for nothing more
    recordSubmit(dir, bundle, outcome.dropped.length > 0);
    console.log(`\nreview saved — the lens viewer picks it up, and its header's Review opens it`);
    const submitted = hasUnits(result) ? Object.keys(result.units).length : 0;
    const acceptedAny =
      outcome.accepted.length > 0 ||
      outcome.acceptedOverview ||
      outcome.acceptedPreviews > 0 ||
      outcome.acceptedSequences > 0 ||
      outcome.acceptedPseudocode > 0;
    if (!acceptedAny && (submitted > 0 || outcome.dropped.length > 0)) process.exitCode = 1;
    return;
  }
  throw new Error(`unknown review subcommand "${sub ?? ''}" — use prepare or submit`);
}
