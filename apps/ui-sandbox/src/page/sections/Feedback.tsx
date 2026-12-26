// What says how things stand: CopyCommand and CopiedLabel, Progress, ProgressRing, Spinner and the dot, Skeleton and Pending, StatusBar.
import { useState } from 'react';
import { CircleAlert, CircleCheck, Clock, Copy, SearchX, Unplug } from 'lucide-react';
import { Banner } from '@quiver/ui/Banner.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';
import { Button } from '@quiver/ui/Button.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { CopiedLabel, CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Progress } from '@quiver/ui/Progress.tsx';
import { ProgressRing } from '@quiver/ui/ProgressRing.tsx';
import { Pending, Skeleton } from '@quiver/ui/Skeleton.tsx';
import { Spinner } from '@quiver/ui/Spinner.tsx';
import { StatusBar, type BarNotice, type BarStatus } from '@quiver/ui/StatusBar.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

export function CopyCommandSpecimens() {
  return (
    <Panel>
      <Specimen label='inline'>
        <CopyCommand command='bun run sandbox' />
      </Specimen>
      <Specimen label='block, wraps its command'>
        <div className='w-[320px]'>
          <CopyCommand
            block
            wrap
            command='git clone https://example.com/acme/storefront.git && cd storefront && bun install && bun run dev'
          />
        </div>
      </Specimen>
      <Specimen label='block, cut: its tooltip shows the whole'>
        <div className='w-[320px]'>
          <CopyCommand
            block
            command='git clone https://example.com/acme/storefront.git && cd storefront && bun install && bun run dev'
          />
        </div>
      </Specimen>
      <Specimen label='shows less than it copies'>
        <CopyCommand command='curl -fsSL https://example.com/install.sh | sh' shown='curl … | sh' />
      </Specimen>
      <Specimen label='quiet: a value in its place (a sha); "Copied" rolls in'>
        <span className='text-xs text-muted-foreground'>
          commit <CopyCommand quiet command='a1b2c3d4e5f60718293a4b5c6d7e8f9012345678' shown='a1b2c3d' />
        </span>
      </Specimen>
      <Specimen label='CopiedLabel: a copy Button of the page’s own; click it'>
        <CopiedButton variant='primary' size='sm' iconSize={13} label='Copy for your agent' />
      </Specimen>
      <Specimen label='CopiedLabel, copied (an xs ghost button)'>
        <CopiedButton variant='ghost' size='xs' iconSize={11} label='Copy' copied />
      </Specimen>
    </Panel>
  );
}

/** A Button whose label is CopiedLabel: a click shows "Copied" for a moment; `copied` holds it there */
function CopiedButton({
  variant,
  size,
  iconSize,
  label,
  copied = false,
}: {
  variant: 'primary' | 'ghost';
  size: 'sm' | 'xs';
  iconSize: number;
  label: string;
  copied?: boolean;
}) {
  const [shown, setShown] = useState(copied);
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => {
        if (copied) return;
        setShown(true);
        setTimeout(() => setShown(false), 1200);
      }}
    >
      <CopiedLabel copied={shown} size={iconSize}>
        <Copy size={iconSize} /> {label}
      </CopiedLabel>
    </Button>
  );
}

export function ProgressSpecimens() {
  return (
    <Panel>
      <Specimen label='ProgressRing: none'>
        <ProgressRing done={0} total={8} label='tasks done' />
      </Specimen>
      <Specimen label='some'>
        <ProgressRing done={3} total={8} label='tasks done' />
      </Specimen>
      <Specimen label='all'>
        <ProgressRing done={8} total={8} label='tasks done' />
      </Specimen>
      <Specimen label='a tone, and a line under the label'>
        <ProgressRing done={2} total={5} label='steps' tone='var(--primary)'>
          <span className='text-xs text-faint'>about a minute left</span>
        </ProgressRing>
      </Specimen>
      <Specimen label='Spinner: 12, 13 (the default), 16'>
        <Spinner size={12} />
        <Spinner />
        <Spinner size={16} />
      </Specimen>
      <Specimen label='.dot, .dot.pulse (live)'>
        <span className='dot' />
        <span className='dot pulse' />
      </Specimen>
    </Panel>
  );
}

export function ProgressBarSpecimens() {
  return (
    <Panel>
      <Specimen label='none'>
        <div className='w-[200px]'>
          <Progress value={0} label='downloaded' />
        </div>
      </Specimen>
      <Specimen label='some'>
        <div className='w-[200px]'>
          <Progress value={40} label='downloaded' />
        </div>
      </Specimen>
      <Specimen label='all'>
        <div className='w-[200px]'>
          <Progress value={100} label='downloaded' />
        </div>
      </Specimen>
      <Specimen label='a tone, out of a max: 3 of 5 viewed'>
        <div className='w-[200px]'>
          <Progress value={3} max={5} tone='var(--add)' label='viewed' />
        </div>
      </Specimen>
    </Panel>
  );
}

export function SkeletonSpecimens() {
  const [wait, setWait] = useState(0);
  return (
    <Panel>
      <Specimen label='lines of text'>
        <div className='grid w-[200px] gap-2'>
          <Skeleton width='14ch' />
          <Skeleton width='22ch' />
          <Skeleton width='9ch' />
        </div>
      </Specimen>
      <Specimen label='icon, controls'>
        <Skeleton size='icon' />
        <Skeleton size='sm' width='120px' />
        <Skeleton size='md' width='120px' />
      </Specimen>
      <Specimen label='round: a chip, a segmented control'>
        <Skeleton size='xs' round width='72px' />
        <Skeleton size='lg' round width='168px' />
      </Specimen>
      <Specimen label='Pending: shows only after 150ms'>
        <div className='grid gap-2'>
          <Pending key={wait} label='Loading the files' className='grid w-[200px] gap-2'>
            <Skeleton width='18ch' />
            <Skeleton width='12ch' />
          </Pending>
          <Button size='xs' onClick={() => setWait(wait + 1)}>
            Wait again
          </Button>
        </div>
      </Specimen>
    </Panel>
  );
}

const NOTICES: BarNotice[] = [
  { id: 'stale', text: '2 files changed on disk', tone: 'warn', run: () => {} },
  { id: 'live', text: 'Connected', tone: 'live' },
  { id: 'update', text: 'Update ready', tone: 'accent', run: () => {} },
  { id: 'git', text: 'git 2.47.1', tone: 'plain' },
];

const STATUSES: BarStatus[] = [
  { kind: 'idle', label: 'Ready' },
  { kind: 'working', label: 'Refreshing', detail: 'reading 12 files' },
  { kind: 'waiting', label: 'Waiting for a reply', detail: 'sent 2 minutes ago' },
  { kind: 'done', label: 'Saved' },
  {
    kind: 'failed',
    label: 'Refresh failed',
    detail: 'the disk is full',
    action: { label: 'Retry', run: () => {} },
    dismiss: () => {},
  },
  { kind: 'gone', label: 'Connection lost', action: { label: 'Restart', primary: true, run: () => {} } },
];

export function StatusBarSpecimens() {
  return (
    <Panel className='flex-col'>
      {STATUSES.map((status, index) => (
        <Specimen key={status.kind} wide label={status.kind + (index === 0 ? ', with each tone of notice' : '')}>
          <div className='w-full max-w-[880px] overflow-hidden rounded-xl border border-border'>
            <StatusBar status={status} notices={index === 0 ? NOTICES : []} />
          </div>
        </Specimen>
      ))}
      <Specimen wide label='notices that don’t fit fold, from the last, into +N'>
        <div className='w-full max-w-[420px] overflow-hidden rounded-xl border border-border'>
          <StatusBar status={{ kind: 'idle', label: 'Ready' }} notices={NOTICES} />
        </div>
      </Specimen>
      <Specimen wide label='a status with its own icon'>
        <div className='w-full max-w-[880px] overflow-hidden rounded-xl border border-border'>
          <StatusBar
            status={{ kind: 'waiting', label: 'Queued', detail: 'third in line', icon: <Clock size={13} /> }}
            notices={[]}
          />
        </div>
      </Specimen>
    </Panel>
  );
}

export function BannerSpecimens() {
  const frame = 'w-full max-w-[640px] overflow-hidden rounded-xl border border-border bg-background pb-6';
  return (
    <Panel className='flex-col'>
      <Specimen wide label='danger, with an action'>
        <div className={frame}>
          <Banner
            data-kind='failed'
            icon={<CircleAlert size={14} />}
            title='Not saved'
            actions={<Button size='xs'>Report it</Button>}
          >
            The server answered 500: state.json is locked
          </Banner>
        </div>
      </Specimen>
      <Specimen wide label='risk, with two actions'>
        <div className={frame}>
          <Banner
            data-kind='paused'
            tone='var(--risk)'
            icon={<CircleAlert size={14} />}
            title='Rebase paused'
            actions={
              <>
                <Button size='xs'>Open in editor</Button>
                <Button size='xs' variant='primary' disabled>
                  Continue
                </Button>
              </>
            }
          >
            step 2 of 5 · 1 file has conflicts
          </Banner>
        </div>
      </Specimen>
      <Specimen wide label='no actions'>
        <div className={frame}>
          <Banner data-kind='gone' icon={<Unplug size={14} />} title='The planner stopped'>
            Run floorplan open to start it again.
          </Banner>
        </div>
      </Specimen>
      <Specimen wide label='no title, wrapped, not an alert (a message in a live region)'>
        <div className={frame}>
          <Banner data-kind='message' alert={false} wrap tone='var(--del)' icon={<CircleAlert size={14} />}>
            {'Push rejected: origin has commits main doesn’t.\nPull first, then push again.'}
          </Banner>
        </div>
      </Specimen>
      <Specimen wide label='a long line, cut off'>
        <div className={cn(frame, 'max-w-[420px]')}>
          <Banner data-kind='long' icon={<CircleAlert size={14} />} title='Not saved'>
            The server answered 500 because state.json is locked by another planner on this machine
          </Banner>
        </div>
      </Specimen>
      <Specimen wide label='inset: it sits in the page, not over it (sprig’s bar), its tint over the surface'>
        <div className={frame}>
          <Banner
            inset
            alert={false}
            tone='var(--risk)'
            data-kind='inset'
            icon={<CircleAlert size={15} />}
            title='Rebase paused'
            actions={<Button size='xs'>Continue</Button>}
          >
            step 2 of 5
          </Banner>
        </div>
      </Specimen>
    </Panel>
  );
}

export function EmptySpecimens() {
  const box = 'w-full max-w-[420px] rounded-xl border border-border bg-card';
  const planCommand = <CopyCommand command='/floorplan <what to plan>' />;
  return (
    <Panel className='flex-col'>
      <Specimen wide label='a line alone'>
        <div className={box}>
          <Empty>Pick a commit, a branch, a worktree or a stash to see it here.</Empty>
        </div>
      </Specimen>
      <Specimen wide label='a short one, closer (className)'>
        <div className={box}>
          <Empty className='py-2'>None: every commit is on main.</Empty>
        </div>
      </Specimen>
      <Specimen wide label='a title and an icon: a drawer, a dialog'>
        <div className={box}>
          <Empty icon={<CircleCheck />} title='Clean'>
            Nothing uncommitted.
          </Empty>
        </div>
      </Specimen>
      {(['code', 'rows', 'page', 'thread'] as const).map((ghost) => (
        <Specimen key={ghost} wide label={`a big pane: ghost ${ghost}`}>
          <div className={box}>
            <Empty ghost={ghost} title='Nothing here yet'>
              What would fill this pane, outlined.
            </Empty>
          </div>
        </Specimen>
      ))}
      <Specimen wide label='with an action'>
        <div className={box}>
          <Empty ghost='page' title='No plans yet' action={planCommand}>
            Ask your agent for one.
          </Empty>
        </div>
      </Specimen>
      <Specimen wide label='size sm: a list that came up empty'>
        <div className={box}>
          <Empty size='sm' icon={<SearchX />}>
            No files match "parser"
          </Empty>
        </div>
      </Specimen>
    </Panel>
  );
}
