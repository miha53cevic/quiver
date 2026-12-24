// The agent's state, as a tab on the top edge of the dock's card where the reader acts: listening, working (and for
// how long), quiet (working past WORKING_FOR_MS: no word, the timer still counting), or nobody there. A new state
// morphs in: the tab glides to its new width, the words roll, the mark changes shape; the card's border has a light
// running round it while the agent works (Composer). A send flies into the tab (flyInto), and a reply grows out of it
// (ReplyPeek takes its place) and morphs back into it, the reply's mark flying home into the tab's. On a closed plan
// the tab shows only while the agent works (building it) or is quiet. On an open plan a click on the tab (or h) folds
// the composer away: it drops past the pane's bottom edge, leaving a see-through handle (index.tsx, DockSheet.tsx).
import { ChevronDown } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef } from 'react';
import { cn } from '@quiver/ui/cn.ts';
import { riseIn } from '@quiver/ui/motion.ts';
import { rollLabel } from '@quiver/ui/motion.ts';
import { morphWidth } from '../../../ui/motion.ts';
import { Ticker } from '@quiver/ui/Ticker.tsx';
import { tabPlace, toggleDock } from '../../actions.ts';
import { onIt } from '../../../shared/agent.ts';
import { useAgent } from '../../hooks/useAgent.ts';
import { usePlanner } from '../../store.ts';

/** What the mark and the words say: the agent's state, and "sent" for a send nobody is there to take */
export function useAgentKind() {
  const outbox = usePlanner((state) => state.view?.state.outbox.length ?? 0);
  const { agent, working } = useAgent();
  const kind = agent === 'none' && outbox > 0 ? 'sent' : agent;
  const dot =
    kind === 'working'
      ? 'var(--primary)'
      : kind === 'quiet'
        ? 'var(--risk)'
        : kind === 'listening'
          ? 'var(--add)'
          : kind === 'sent'
            ? 'var(--risk)'
            : 'var(--faint)';
  return { agent, kind, dot, working };
}

/** One element that changes shape with the agent's state (ui/styles/app.css .agent-mark) */
export const AgentMark = ({ kind, dot, className }: { kind: string; dot: string; className?: string }) => (
  <span className={cn('agent-mark', className)} data-agent={kind} style={{ ['--dot' as string]: dot }}>
    {/* working: its ring still turns with less motion asked for, as a spinner does */}
    <span className={kind === 'working' ? 'keep-motion' : undefined} />
  </span>
);

export function AgentTab({ closed = false }: { closed?: boolean }) {
  const status = usePlanner((state) => state.view?.state.status);
  const { agent, kind, dot, working } = useAgentKind();
  const tab = useRef<HTMLElement | null>(null);
  const label = useRef<HTMLSpanElement>(null);
  /** What the tab said last, and how wide it was: what the next state morphs from */
  const last = useRef<{ kind: string; width: number; text: string } | null>(null);
  // stable, so it runs when the tab mounts and not on every render (a new callback is called again)
  const mount = useCallback((element: HTMLElement | null) => {
    tab.current = element;
    if (!element) return;
    if (tabPlace.folded) tabPlace.folded = false;
    else riseIn(element);
  }, []);
  useLayoutEffect(() => {
    const element = tab.current;
    const text = label.current;
    if (!element || !text) return;
    const was = last.current;
    if (was && was.kind !== kind) {
      morphWidth(element, was.width);
      rollLabel(text, was.text);
    }
    last.current = { kind, width: element.offsetWidth, text: text.textContent ?? '' };
    const box = element.getBoundingClientRect();
    if (!closed) tabPlace.box = { left: box.left, width: box.width, height: box.height };
  });
  if (!status) return null;
  const words =
    kind === 'working'
      ? status === 'built'
        ? 'Agent building'
        : 'Agent working'
      : kind === 'quiet'
        ? 'No word from the agent'
        : kind === 'listening'
          ? 'Agent listening'
          : kind === 'sent'
            ? 'Sent · no agent is listening'
            : 'No agent listening';
  const className = cn(
    'agent-tab group/agent ml-4 inline-flex h-6 flex-none items-center gap-2 self-start overflow-hidden pl-2 text-xs whitespace-nowrap',
    closed ? 'bg-popover pr-3' : 'bg-card pr-2',
    agent === 'working' ? 'text-foreground' : 'text-muted-foreground',
  );
  const content = (
    <>
      <AgentMark kind={kind} dot={dot} />
      {/* the stage the old words roll out over */}
      <span className='relative inline-block'>
        <span ref={label} className='inline-block'>
          {words}
          {onIt(agent) && (
            <>
              {' · '}
              {/* only the digits that changed roll */}
              <Ticker text={working} />
            </>
          )}
        </span>
      </span>
    </>
  );
  // a closed plan has no composer to fold: there the tab is only a status
  if (closed)
    return (
      <span ref={mount} data-part='status' data-agent={agent} className={className}>
        {content}
      </span>
    );
  // a bare button: the agent's tab over the card's top border (.agent-tab) is floorplan's own shape, no primitive's
  return (
    <button
      ref={mount}
      type='button'
      data-part='status'
      data-agent={agent}
      aria-expanded
      aria-label='Fold the composer away'
      className={cn(className, 'cursor-pointer')}
      onClick={toggleDock}
    >
      {content}
      {/* its quiet sign that it folds: always there */}
      <ChevronDown
        size={12}
        className='flex-none text-faint motion-colors group-hover/agent:text-muted-foreground'
        aria-hidden
      />
    </button>
  );
}
