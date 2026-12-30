// The header's review button: where the agent's review stands, and the way on from there. With a review
// written, it opens and closes the panel (p); a state that needs words or a choice gets a dropdown (▾),
// beside the main part when there is a review to open too.

import type { ReactNode } from 'react';
import clsx from 'clsx';
import { ChevronDown, Sparkles } from 'lucide-react';
import { useLens } from '../../../store.ts';
import { hasReview, reviewPhase } from '../../../model/review.ts';
import { isBusy, runGoing } from '../../../model/status.ts';
import { runAgentReview, togglePanel } from '../../../actions/agentReview.ts';
import { Checkout, Failed, OwnAgent, Running, Stalled } from './Status.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { Menu } from '@quiver/ui/Menu.tsx';
import { morphWidth } from '@quiver/ui/motion.ts';
import { Spinner } from '@quiver/ui/Spinner.tsx';

/** The dropdown's content: a popover of words, its action last */
const MENU = 'flex w-[380px] flex-col gap-2 p-3 text-xs/[1.6] text-muted-foreground';

const dot = (color: string) => <span className='dot' style={{ '--dot': color } as React.CSSProperties} />;

/** A ref callback: the button in `box` glides to its new width when its words change */
function glideWidth(box: HTMLElement | null) {
  if (!box) return;
  const width = () => box.querySelector('button')?.offsetWidth ?? 0;
  let was = width();
  // called once React has changed the words, before they're painted
  const observer = new MutationObserver(() => {
    const from = was;
    was = width();
    if (from && was) morphWidth(box.querySelector('button'), from);
  });
  observer.observe(box, { childList: true, subtree: true, characterData: true });
  return () => observer.disconnect();
}

export function ReviewButton() {
  return (
    <span ref={glideWidth} className='inline-flex [&_button]:overflow-hidden'>
      <PhaseButton />
    </span>
  );
}

function PhaseButton() {
  const state = useLens((state) => ({
    phase: reviewPhase(state),
    written: hasReview(state.data.review),
    own: state.data.agent === null,
    build: state.reviewBuild,
    going: runGoing(state),
    error: state.agentRun?.error ?? null,
    open: !state.panelClosed,
    // lens's own run asked for, before the agent's first write shows where it got to
    starting: isBusy(state, 'agent-review') || !!state.agentRun?.running,
  }));
  const { phase, written } = state;
  if (phase === 'none') return null;

  if (phase === 'done' || (phase === 'unwritten' && !state.own)) {
    const done = phase === 'done';
    return (
      <Button
        id='review-btn'
        data-part='review-btn'
        data-phase={phase}
        size='sm'
        aria-pressed={done ? state.open : undefined}
        shortcut={done ? 'p' : undefined}
        tip={done ? (state.open ? 'Close the review' : 'Open the review') : undefined}
        disabled={!done && state.starting}
        onClick={done ? togglePanel : () => void runAgentReview()}
      >
        {done ? (
          'Review'
        ) : state.starting ? (
          <>
            <Spinner size={13} /> Starting the review…
          </>
        ) : (
          <>
            <Sparkles size={13} /> Review with agent
          </>
        )}
      </Button>
    );
  }

  let face: ReactNode;
  let menu: ReactNode;
  switch (phase) {
    case 'unwritten':
      face = (
        <>
          <Sparkles size={13} /> Review with agent
        </>
      );
      menu = <OwnAgent />;
      break;
    case 'checkout':
      face = (
        <>
          <Sparkles size={13} /> Review with agent
        </>
      );
      menu = <Checkout />;
      break;
    case 'running': {
      const build = state.going!;
      face = (
        <>
          <Spinner size={13} /> Reviewing{build.stage === 'changes' ? ' · ' + build.done + ' of ' + build.total : '…'}
        </>
      );
      menu = <Running build={build} />;
      break;
    }
    case 'stalled':
      face = (
        <>
          <Sparkles size={13} /> Review unfinished {dot('var(--mod)')}
        </>
      );
      menu = <Stalled build={state.build!} />;
      break;
    case 'failed':
      face = (
        <>
          <Sparkles size={13} /> Review with agent {dot('var(--destructive)')}
        </>
      );
      menu = <Failed error={state.error!} />;
      break;
  }
  // over a review written before: its main part opens it, and the dropdown is beside it
  const split = written && (phase === 'failed' || phase === 'stalled');
  const trigger = (
    <Button
      id='review-more'
      data-part='review-more'
      data-phase={phase}
      size='sm'
      aria-label={split ? 'More about the review' : undefined}
      className={clsx('data-popup-open:bg-muted', split && '-ml-px rounded-l-none px-1.5')}
    >
      {!split && face}
      <ChevronDown size={12} />
    </Button>
  );
  return (
    <span className='inline-flex items-center'>
      {split && (
        <Button
          id='review-btn'
          data-part='review-btn'
          data-phase={phase}
          size='sm'
          aria-pressed={state.open}
          shortcut='p'
          tip={state.open ? 'Close the review' : 'Open the review'}
          className='rounded-r-none'
          onClick={togglePanel}
        >
          Review {phase === 'failed' ? dot('var(--destructive)') : dot('var(--mod)')}
        </Button>
      )}
      {/* keyed by the state: a dropdown left open doesn't carry over to the next one */}
      <Menu key={phase} id='review-more' button={trigger} part='review-menu' className={MENU}>
        {menu}
      </Menu>
    </span>
  );
}
