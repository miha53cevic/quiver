// The strip under the panel's tabs, on every tab, while the review isn't the newest: a newer one waits
// (the stamp poll found it), or the diff changed since it was written.

import { RefreshCw, Sparkles } from 'lucide-react';
import { useLens } from '../../store.ts';
import { reviewStale } from '../../model/review.ts';
import { showNewerReview } from '../../actions/agentReview.ts';
import { WriteReview } from '../WriteReview.tsx';
import { Banner } from '@quiver/ui/Banner.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';

export function Fresh() {
  const { newer, stale, branch } = useLens((state) => ({
    newer: state.reviewDot,
    stale: reviewStale(state),
    branch: state.data.review?.checkout?.branch ?? null,
  }));
  if (newer) {
    return (
      <Banner
        data-part='review-fresh'
        data-fresh='newer'
        tone='var(--primary)'
        icon={<Sparkles size={13} />}
        title='Newer review ready'
        alert={false}
        inset
        wrap
        className='flex-none'
        actions={
          <Button size='xs' variant='primary' onClick={showNewerReview}>
            Show it
          </Button>
        }
      >
        Written for the code as it is now. Your marks carry over where a finding is the same.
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
