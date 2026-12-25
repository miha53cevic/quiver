// The panel's first tab: the agent's account of the whole diff, and how many findings of each kind it
// left open (a count to read, not a filter: the Findings tab lists them).

import clsx from 'clsx';
import { type SignalId, useLens } from '../../store.ts';
import { findingLists, type PlacedFinding } from '../../model/review.ts';
import { SIGNALS } from '../../model/signals.ts';
import { memo } from '../../shared.ts';
import { AgentText } from '../AgentText.tsx';
import { SignalIcon } from '../SignalIcon.tsx';
import { WriteReview } from '../WriteReview.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';

const KINDS: SignalId[] = ['bug', 'risk', 'question', 'breaks'];

const kindCounts = memo((open: PlacedFinding[]): Record<SignalId, number> => {
  const counts = { bug: 0, risk: 0, question: 0, breaks: 0 };
  for (const placed of open) counts[placed.finding.kind]++;
  return counts;
});

export function Overview() {
  const { overview, label, counts, flagged } = useLens((state) => {
    const { open, dismissed } = findingLists(state);
    return {
      overview: state.data.summary?.overview ?? null,
      label: state.data.label,
      counts: kindCounts(open),
      flagged: open.length + dismissed.length > 0,
    };
  });
  const shown = KINDS.filter((kind) => counts[kind] > 0);
  return (
    <div data-part='review-overview' className='flex max-w-[76ch] flex-col gap-4 px-5 py-4'>
      <h2
        data-part='review-title'
        className='m-0 font-serif text-xl/[1.25] font-bold tracking-[-0.01em] text-balance text-foreground'
      >
        {overview?.title ?? label ?? 'The changes'}
      </h2>
      {overview ? (
        <div data-part='review-what' className='flex flex-col gap-3 text-sm/[1.65] text-pretty text-foreground'>
          {overview.what.split('\n\n').map((paragraph, paragraphIndex) => (
            <p key={paragraphIndex} className='m-0'>
              <AgentText text={paragraph} />
            </p>
          ))}
        </div>
      ) : (
        <div data-part='no-overview' className='flex flex-col gap-2 text-sm text-muted-foreground'>
          The agent wrote no overview of this diff: its findings are under their lines.
          <WriteReview label='Write it again' />
        </div>
      )}
      {shown.length > 0 && (
        <div className='flex flex-wrap gap-1'>
          {shown.map((kind) => (
            <Tag
              key={kind}
              data-part='review-count'
              data-sig={kind}
              className={clsx(
                'sig-' + kind,
                '[&>span:first-child]:text-(--sig) [&_b]:text-foreground [&_b]:tabular-nums',
              )}
              icon={<SignalIcon signal={kind} size={11} />}
            >
              <b>{counts[kind]}</b> {counts[kind] === 1 ? SIGNALS[kind].one : SIGNALS[kind].many}
            </Tag>
          ))}
        </div>
      )}
      {!flagged && (
        <p data-part='review-clean' className='m-0 text-sm text-muted-foreground'>
          The agent flagged nothing in this diff.
        </p>
      )}
    </div>
  );
}
