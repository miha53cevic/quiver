// The panel's Findings tab, as an editor's Problems list: a row per file (its status, name, folder and
// how many), its findings under it, one line each, their icon saying the kind. A click lands on the
// finding's line. The resolved ones fold into a group at the end; one opened from there shows its card
// in the code, with Restore.

import { useState } from 'react';
import clsx from 'clsx';
import { ChevronDown, ChevronRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { toggled, useLens } from '../../store.ts';
import { findingLists, type PlacedFinding } from '../../model/review.ts';
import { openFinding } from '../../actions/agentReview.ts';
import { baseName, fileStatus } from '../../shared.ts';
import { SignalIcon } from '../SignalIcon.tsx';
import { AgentText } from '../AgentText.tsx';
import { Count } from '@quiver/ui/Count.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';
import { ListRow } from '@quiver/ui/ListRow.tsx';
import { StatusLetter } from '@quiver/ui/FileStatus.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';

/** A row of the list: one line, an editor's Problems row's height */
const ROW = 'flex h-[22px] w-full min-w-0 items-center gap-1.5 rounded-none pr-3 text-xs';

export function Findings() {
  const { lists, focused, files } = useLens((state) => ({
    lists: findingLists(state),
    focused: state.focusedFinding,
    files: state.data.files,
  }));
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set());
  const [showDismissed, setShowDismissed] = useState(false);
  const paths = [...new Set(lists.open.map((placed) => placed.path))];

  const row = (placed: PlacedFinding, dismissed: boolean) => {
    const { finding, stale } = placed;
    return (
      <ListRow
        key={finding.key}
        data-part='finding-row'
        data-finding={finding.key}
        data-kind={finding.kind}
        data-stale={stale || undefined}
        selected={finding.key === focused}
        className={clsx(ROW, 'pl-9', 'sig-' + finding.kind)}
        onClick={() => openFinding(placed)}
      >
        <span className={clsx('inline-flex flex-none', dismissed ? 'text-muted-foreground' : 'text-(--sig)')}>
          <SignalIcon signal={finding.kind} size={13} />
        </span>
        <span
          className={clsx(
            'min-w-0 truncate font-normal',
            dismissed ? 'line-through' : stale ? 'text-muted-foreground' : 'text-foreground',
            '[&_.cite]:hidden',
          )}
          {...tipAttrs(finding.text, { cut: true })}
        >
          <AgentText text={finding.text} />
        </span>
        {stale && (
          <span className='ml-auto inline-flex flex-none items-center gap-1 text-mod'>
            <RefreshCw size={11} /> code changed since
          </span>
        )}
      </ListRow>
    );
  };

  return (
    <div data-part='review-findings' className='py-1 font-sans'>
      {paths.map((path) => {
        const mine = lists.open.filter((placed) => placed.path === path);
        const open = !shut.has(path);
        const status = files.find((file) => file.file === path)?.status;
        const folder = path.split('/').slice(0, -1).join('/');
        return (
          <div key={path} data-part='finding-file' data-path={path}>
            <ListRow className={clsx(ROW, 'pl-2')} aria-expanded={open} onClick={() => setShut(toggled(shut, path))}>
              {open ? (
                <ChevronDown size={13} className='flex-none' />
              ) : (
                <ChevronRight size={13} className='flex-none' />
              )}
              {status && <StatusLetter status={fileStatus(status)} />}
              <span className='flex-none font-mono text-foreground'>{baseName(path)}</span>
              <span className='min-w-0 truncate font-mono text-faint'>{folder}</span>
              <Count>{mine.length}</Count>
            </ListRow>
            {open && mine.map((placed) => row(placed, false))}
          </div>
        );
      })}
      {lists.open.length === 0 &&
        (lists.dismissed.length === 0 ? (
          <Empty data-part='findings-empty' icon={<ShieldCheck />} title='Nothing flagged'>
            The agent found nothing to flag in this diff.
          </Empty>
        ) : (
          <Empty data-part='findings-empty' icon={<ShieldCheck />} title='No open findings'>
            Every finding is resolved.
          </Empty>
        ))}
      {lists.dismissed.length > 0 && (
        <div data-part='findings-resolved' className='mt-1'>
          <ListRow
            className={clsx(ROW, 'pl-2')}
            aria-expanded={showDismissed}
            onClick={() => setShowDismissed(!showDismissed)}
          >
            {showDismissed ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>Resolved</span>
            <Count>{lists.dismissed.length}</Count>
          </ListRow>
          {showDismissed && lists.dismissed.map((placed) => row(placed, true))}
        </div>
      )}
    </div>
  );
}
