import { ExternalLink } from 'lucide-react';
import type { RepoInfo } from '../../../shared/api.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';

/**
 * The PR CLI answered, and there is nothing open: said as that, not as a CLI that isn't there.
 * A closed or merged pull request still opens by its number.
 */
export function NoOpenPrs({ github }: { github: NonNullable<RepoInfo['github']> }) {
  return (
    <Empty
      data-part='no-open-prs'
      ghost='rows'
      title='No open pull requests'
      className='border border-input py-6'
      action={
        // in the picker's form: a plain button, or it would open the review
        <Button type='button' size='sm' className='font-mono' onClick={() => window.lensApp.launcher.openRepo()}>
          <ExternalLink size={13} />
          github.com/{github.owner}/{github.repo}
        </Button>
      }
    >
      None are open on GitHub. A closed or merged one still opens: type its number above.
    </Empty>
  );
}
