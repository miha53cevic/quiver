// The review pill under the code: move through the review, marking each file viewed on the way.
// Progress itself is the sidebar's ring.

import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import { getState, useLens } from '../store.ts';
import { activeFile } from '../model/plans.ts';
import { fileProgress } from '../model/progress.ts';
import { nextFile, viewedNextFile } from '../actions/review.ts';
import { stepFile } from '../actions/tabs.ts';
import { toggleFileViewed } from '../actions/prefs.ts';
import { isTestFile, plural } from '../shared.ts';
import { confirmedLabel, handoff } from '../model/realConcerns.ts';
import { copyForAgent } from '../actions/notes.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { CopiedLabel } from '@quiver/ui/CopyCommand.tsx';
import { riseIn } from '@quiver/ui/motion.ts';

/** What the pill offers, for the open file. */
type Stage = 'hidden' | 'todo' | 'last' | 'done' | 'all';

/** It floats over the code: the popover look, as a menu's */
const PILL =
  'absolute bottom-4 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-1 rounded-lg bg-popover p-1 whitespace-nowrap shadow-md ring-1 ring-foreground/10';
/** Where the review stands, in Next's place and sized as a small Button: nothing clicks it. Green: viewed */
const STATE = 'inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-add';

export function ReviewPill() {
  const pill = useLens((state) => {
    const progress = fileProgress(state);
    const file = activeFile(state);
    const shown = !!file && !(state.hideTests && isTestFile(file.file));
    let stage: Stage = 'hidden';
    if (progress.total > 0 && shown) {
      if (progress.done === progress.total) stage = 'all';
      else if (progress.currentDone) stage = 'done';
      else stage = progress.next === null ? 'last' : 'todo';
    }
    // only once all is viewed: what there is to hand the agent, as its label
    const ready = stage === 'all' ? handoff(state) : null;
    const handoffLabel = ready && ready.items.length + ready.notes.length > 0 ? confirmedLabel(ready) : '';
    return {
      copied: state.handoffCopied,
      stage,
      handoffLabel,
      total: progress.total,
      atStart: progress.atStart,
      atEnd: progress.atEnd,
    };
  });
  if (pill.stage === 'hidden') return null;
  const undo = () => toggleFileViewed(getState().active);

  return (
    <div className={PILL} id='review-pill'>
      <Button
        variant='ghost'
        size='sm'
        id='review-prev'
        aria-label='Prev'
        disabled={pill.atStart}
        onClick={() => stepFile(-1)}
      >
        <ArrowLeft size={13} /> <span className='@max-[800px]/editor:hidden'>Prev</span>
      </Button>
      {/* the review's state where Next was, sized as that button: nothing clicks it, so a span, not a Button */}
      {pill.stage === 'all' && (
        <span ref={riseIn} className={STATE} id='review-next'>
          <Check size={13} /> All {pill.handoffLabel ? pill.total : plural(pill.total, 'file')} viewed
        </span>
      )}
      {/* the review is done and there's something for the agent: handing it over is what's next */}
      {pill.stage === 'all' && pill.handoffLabel && (
        <Button
          variant='primary'
          size='sm'
          id='review-handoff'
          data-copied={pill.copied ? '' : undefined}
          onClick={(event) => void copyForAgent(handoff(getState()), event.currentTarget)}
        >
          <CopiedLabel copied={pill.copied} size={13}>
            <Copy size={13} /> Copy {pill.handoffLabel}
            <span className='@max-[800px]/editor:hidden'> for your agent</span>
          </CopiedLabel>
        </Button>
      )}
      {pill.stage === 'done' && (
        <span ref={riseIn} className={STATE} id='review-next'>
          <Check size={13} /> Viewed
        </span>
      )}
      {(pill.stage === 'todo' || pill.stage === 'last') && (
        <Button variant='primary' size='sm' id='review-next' onClick={viewedNextFile}>
          <Check size={13} />
          {pill.stage === 'todo' ? (
            <>
              {/* on a narrow pane: "Viewed →" */}
              <span>
                Viewed
                <span className='@max-[800px]/editor:hidden'> · next file</span>
              </span>
              <ArrowRight size={13} className='hidden @max-[800px]/editor:inline' />
            </>
          ) : (
            'Mark viewed'
          )}
        </Button>
      )}
      {(pill.stage === 'done' || pill.stage === 'all') && (
        <Button variant='ghost' size='sm' id='review-undo' onClick={undo}>
          Undo
        </Button>
      )}
      {pill.stage === 'done' && !pill.atEnd && (
        <Button variant='ghost' size='sm' onClick={nextFile}>
          Next <ArrowRight size={13} />
        </Button>
      )}
    </div>
  );
}
