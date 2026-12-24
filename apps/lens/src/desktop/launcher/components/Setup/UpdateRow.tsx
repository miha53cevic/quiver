import clsx from 'clsx';
import { Check, RefreshCw } from 'lucide-react';
import { textParts, updateText } from '@quiver/update';
import type { LauncherState, UpdateState } from '../../../shared/api.ts';
import { APP } from '../../../shared/release.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { CopyCommand } from '@quiver/ui/CopyCommand.tsx';
import { Spinner } from '@quiver/ui/Spinner.tsx';
import { Card } from '@quiver/ui/Card.tsx';
import { ROW } from './const.ts';
import { ReleaseNotes } from './ReleaseNotes.tsx';

/**
 * The app's own update (main/update.ts), in @quiver/update's words. Checked once a day (unless Auto-check is
 * off) and when the reader asks; a newer release takes the accent on its edge, shows its notes, and its button
 * downloads it and restarts the app. Otherwise the row has this version's notes, folded.
 */
export function UpdateRow({
  update,
  version,
  whatsNew,
  daily,
  checkedAt,
}: {
  update: UpdateState;
  version: string;
  whatsNew: LauncherState['whatsNew'];
  daily: boolean;
  checkedAt: number | null;
}) {
  const { launcher } = window.lensApp;
  const offered = update.kind === 'available';
  const text = updateText(update, {
    app: APP.name,
    version,
    checkedAt,
    daily,
    restartNote: 'An agent running in a review stops.',
  });
  return (
    <Card
      role='listitem'
      className={clsx(ROW, offered && 'ring-tone-line [--tone:var(--primary)]')}
      id='setup-update'
      data-state={update.kind}
    >
      <RefreshCw size={16} />
      <span className='grid min-w-0 gap-1'>
        <span className='flex items-center gap-2 leading-[1.4] font-semibold'>
          {offered && <span className='dot [--dot:var(--primary)]' />}
          {text.title}
        </span>
        <span
          className={clsx(
            'text-xs leading-[1.55] [overflow-wrap:anywhere] [&_code]:text-foreground',
            update.kind === 'failed' ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {textParts(text.line).map((part, index) => (part.code ? <code key={index}>{part.text}</code> : part.text))}
        </span>
        {text.command && (
          <span className='w-fit max-w-full'>
            <CopyCommand command={text.command} />
          </span>
        )}
        {update.kind === 'available' && update.notes && (
          <ReleaseNotes key={update.version} version={update.version} notes={update.notes} open />
        )}
        {update.kind !== 'available' && update.kind !== 'applying' && whatsNew && (
          <ReleaseNotes version={whatsNew.version} notes={whatsNew.notes} open={false} />
        )}
      </span>
      <span className='flex items-center gap-3 self-center'>
        {update.kind === 'current' && (
          <span className='inline-flex items-center gap-1 text-xs whitespace-nowrap text-add'>
            <Check size={13} />
            Latest
          </span>
        )}
        {text.busy && (
          <span
            data-part='update-busy'
            className='inline-flex items-center gap-2 text-xs whitespace-nowrap text-muted-foreground'
          >
            <Spinner />
            {text.busy}
          </span>
        )}
        {text.action?.kind === 'check' && (
          <Button size='sm' onClick={() => launcher.checkUpdate()}>
            {text.action.label}
          </Button>
        )}
        {text.action?.kind === 'apply' && (
          <Button variant='primary' onClick={() => launcher.applyUpdate()}>
            {text.action.label}
          </Button>
        )}
      </span>
    </Card>
  );
}
