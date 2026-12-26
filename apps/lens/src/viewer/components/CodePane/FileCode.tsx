import { type ReactNode, useCallback, useMemo } from 'react';
import clsx from 'clsx';
import { useLens } from '../../store.ts';
import { changeRows } from '../../rows.ts';
import {
  activeFile,
  filePlan,
  isEditor,
  isSplit,
  showsRemoved,
  shownFile,
  splitRows,
  wrapsLines,
} from '../../model/plans.ts';
import { askSelLabels, tintsLeftHalf } from '../../ask/selection.ts';
import { askSelection } from '../../model/askContext.ts';
import { fileNotes } from '../../model/notes.ts';
import { codeLines, isTestFile, listedOnlyCount, widestLine } from '../../shared.ts';
import { CodeRows, holdSelectionSide, SplitRows } from '../CodeRows/index.tsx';
import { CodeCard, removedCount } from '../CodeCard/index.tsx';
import { OverviewRuler } from '../OverviewRuler.tsx';
import { addNoteMarks, OutdatedNotes } from '../Notes/marks.tsx';
import { addFindingMarks, withFindings } from '../FindingCard.tsx';
import { drawingCites, fileFindings } from '../../model/review.ts';
import { restoreFileScroll, saveFileScroll } from './util.ts';
import { SplitScrollbars, wheelHalves } from '../CodeRows/SplitScroll.tsx';
import { findUsages, splitWidth } from '../CodeRows/util.ts';
import { Empty } from '@quiver/ui/Empty.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { setHideTests } from '../../actions/prefs.ts';

/** The open file's code card, or why there's none. */
export function FileCode() {
  const {
    file,
    plan,
    notes,
    draft,
    hiddenAsTest,
    fileCount,
    listedOnly,
    selection,
    showRemoved,
    wordDiff,
    split,
    wraps,
    landed,
    findings,
    concernMarks,
    focused,
    cites,
  } = useLens((state) => {
    const file = shownFile(state, activeFile(state));
    return {
      findings: fileFindings(state, file?.file ?? null),
      concernMarks: state.concernMarks,
      focused: state.focusedFinding,
      cites: drawingCites(state, file?.file ?? null),
      file,
      plan: file ? filePlan(state, file) : null,
      notes: file ? fileNotes(state.notes, file) : null,
      draft: state.noteDraft,
      hiddenAsTest: !!file && state.hideTests && isTestFile(file.file),
      fileCount: state.data.files.length,
      listedOnly: listedOnlyCount(state.data),
      selection: askSelection(state),
      showRemoved: showsRemoved(state),
      wordDiff: state.wordDiff,
      split: isSplit(state),
      wraps: wrapsLines(state),
      landed: state.landed,
    };
  });
  // the kept Ask selection's rows are tinted (the browser's own highlight goes once the rail's input
  // has focus), the row the last jump landed on stays marked, the reader's notes and the agent's findings sit
  // under their lines, and the lines the drawing open in the review panel cites are marked
  const path = file?.file ?? null;
  const marks = useMemo(() => {
    const classes = new Map<string, string>();
    const left = new Map<string, string>();
    const noteNodes = new Map<string, ReactNode[]>();
    for (const label of askSelLabels(selection))
      (tintsLeftHalf(selection, label) ? left : classes).set(label, 'ask-sel');
    if (landed && landed.path === path) classes.set(landed.label, clsx(classes.get(landed.label), 'landed'));
    for (const label of cites) classes.set(label, clsx(classes.get(label), 'cited'));
    if (notes && path) addNoteMarks({ classes, notes: noteNodes }, notes, draft, path);
    addFindingMarks({ classes, notes: noteNodes }, findings, concernMarks, focused);
    return { classes, left, notes: noteNodes };
  }, [selection, landed, path, notes, draft, cites, findings, concernMarks, focused]);
  const flagged = useMemo(
    () => (notes ? withFindings(notes.flagged, findings, concernMarks) : null),
    [notes, findings, concernMarks],
  );
  const changedLines = useMemo(() => new Set(file?.changedLines || []), [file]);
  const { editor, openRemoved } = useLens((state) => ({ editor: isEditor(state), openRemoved: state.openRemoved }));
  const items = useMemo(
    () =>
      editor && plan && path
        ? changeRows(plan.items, changedLines, path, openRemoved, new Set(marks.notes.keys()))
        : plan?.items,
    [editor, plan, path, changedLines, openRemoved, marks],
  );
  const pairs = useMemo(
    () => (split && items ? splitRows(items, file, changedLines) : null),
    [split, items, file, changedLines],
  );
  // stable per file: a new callback would run again on every render and reset the scroll
  const restoreScroll = useCallback((body: HTMLDivElement | null) => restoreFileScroll(body, path), [path]);

  if (!file || !plan || !items) {
    if (fileCount > 0) {
      return (
        <Empty ghost='code' title='No file open'>
          Pick one from the tree.
        </Empty>
      );
    }
    if (listedOnly > 0) {
      return (
        <Empty ghost='code' title='Nothing to analyze'>
          This diff only renamed, deleted or excluded files, or changed binary ones, links, submodules or modes. The
          tree lists them.
        </Empty>
      );
    }
    // a refresh after the changes were undone: lens opens no empty diff, but one can become empty
    return (
      <Empty ghost='code' title='Nothing changed yet'>
        When something does, the status bar offers a refresh.
      </Empty>
    );
  }
  if (hiddenAsTest) {
    return (
      <Empty
        ghost='code'
        title='Only tests here'
        action={
          <Button size='sm' onClick={() => setHideTests(false)}>
            Show tests
          </Button>
        }
      >
        "Hide tests" is on, and every file in this diff is a test.
      </Empty>
    );
  }
  const { lines, removed, replaced } = codeLines(file, wordDiff, showRemoved);
  // side by side numbers the old side too, which may be the longer one
  const oldLineCount = file.lineCount - (file.changedLines?.length ?? 0) + removedCount(file.removals || []);
  const gutter = String(pairs ? Math.max(file.lineCount, oldLineCount) : file.lineCount).length;
  return (
    // keyed by the file: another file mounts afresh, back where the reader left it (scrollStore), even after a refresh
    <CodeCard
      key={file.file}
      path={file.file}
      added={file.changedLines?.length ?? 0}
      removed={removedCount(file.removals || [])}
      tag={file.mode ? 'mode ' + file.mode.from + ' → ' + file.mode.to : undefined}
      notice={file.parseError && 'Folding is off: this file has syntax errors.'}
      ruler={<OverviewRuler path={file.file} items={items} changedLines={changedLines} flagged={flagged!} thumb />}
      bodyRef={restoreScroll}
      onBodyScroll={(event) => saveFileScroll(event.currentTarget, file.file)}
    >
      <div
        // the review pill floats over the code: the last rows can scroll out from under it, as the ruler's do
        className={clsx('code pb-16', pairs && 'split', wraps && 'wrap')}
        style={pairs && !wraps ? splitWidth(widestLine(file), gutter) : undefined}
        id='code'
        onClick={findUsages}
        onMouseDown={pairs ? holdSelectionSide : undefined}
        ref={pairs && !wraps ? wheelHalves : undefined}
      >
        <OutdatedNotes fileNotes={notes!} />
        {pairs ? (
          <SplitRows
            path={file.file}
            items={pairs}
            lines={lines}
            changedLines={changedLines}
            removed={removed}
            replaced={replaced}
            gutter={gutter}
            marks={marks}
          />
        ) : (
          <CodeRows
            path={file.file}
            items={items}
            lines={lines}
            changedLines={changedLines}
            removed={removed}
            replaced={replaced}
            gutter={gutter}
            marks={marks}
            plainLines={editor ? codeLines(file, false, false).lines : undefined}
          />
        )}
        {pairs && !wraps && <SplitScrollbars />}
      </div>
    </CodeCard>
  );
}
