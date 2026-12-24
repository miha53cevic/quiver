// A tab with no repository: the mark, Open (⌘O), and the repositories opened before.

import { FolderOpen } from 'lucide-react';
import { Brand } from '@quiver/ui/Brand.tsx';
import { AppIcon } from '../../ui/Wordmark.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { RecentList } from '@quiver/ui/RecentList.tsx';
import { call } from '../bridge.ts';
import { ago } from '../format.ts';
import { useStore } from '../store.ts';

export function Start() {
  const recents = useStore((state) => state.app?.recents ?? []);
  return (
    <div
      className='flex min-h-0 flex-1 flex-col items-center gap-5 overflow-y-auto px-4 pt-[calc(var(--screen-h)*0.1)] pb-6'
      data-part='start'
    >
      <AppIcon />
      <Brand name='sprig' as='h1' className='text-5xl' />
      <p className='m-0 text-xs text-muted-foreground'>What state did the agents leave the repository in?</p>
      <Button variant='primary' shortcut='⌘O' onClick={() => void call('app:openFolder')}>
        <FolderOpen size={15} /> Open a repository
      </Button>
      <RecentList
        className='w-[min(560px,100%)]'
        items={recents.map((recent) => ({
          id: recent.root,
          name: recent.name,
          detail: [recent.branch, recent.at ? ago(recent.at / 1000) : ''].filter(Boolean).join(' · '),
        }))}
        onOpen={(root) => void call('app:openRecent', root)}
        onForget={(root) => void call('app:forgetRecent', root)}
      />
    </div>
  );
}
