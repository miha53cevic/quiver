// The strip under the panel's tabs, on every tab, while the review isn't the newest: a run writes a new
// one (it takes this one's place once done), or the diff changed since it was written.

import { RefreshCw } from 'lucide-react';
import { useLens } from '../../store.ts';
import { reviewStale } from '../../model/review.ts';
import { runGoing } from '../../model/status.ts';
import { WriteReview } from '../WriteReview.tsx';
import { Banner } from '@quiver/ui/Banner.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Spinner } from '@quiver/ui/Spinner.tsx';

export function Fresh() {
  const { running, stale, branch } = useLens((state) => ({
    running: runGoing(state) !== null,
    stale: reviewStale(state),
    branch: state.data.review?.checkout?.branch ?? null,
  }));
  if (running) {
    return (
      <Banner
        data-part='review-fresh'
        data-fresh='running'
        tone='var(--primary)'
        icon={<Spinner />}
        title='Your agent is writing a new review'
        alert={false}
        inset
        wrap
        className='flex-none'
      >
        This one stays meanwhile; the new one takes its place when it's done.
      </Banner>
    );
  }
  if (!stale) return null;
  return (
    <Banner
      data-part='review-fresh'
      data-fresh='stale'
      tone='var(--mod)'
      icon={<RefreshCw size={13} />}
      title='Out of date'
      alert={false}
      inset
      wrap
      className='flex-none'
      // the agent reviews the checked-out code: this diff's branch first
      actions={
        branch === null ? (
          <WriteReview label='Write it again' size='xs' />
        ) : (
          <CopyCommand command={'git checkout ' + branch} />
        )
      }
    >
      The diff changed since the agent reviewed it. Findings on code that changed are marked.
      {branch !== null && ' To write it again, check its branch out first.'}
    </Banner>
  );
}
