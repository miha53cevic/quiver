import { Activity } from 'lucide-react';
import { useLens } from '../store.ts';
import { Button } from '@quiver/ui/Button.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { listRow } from '@quiver/ui/ListRow.tsx';
import { Empty } from '@quiver/ui/Empty.tsx';
import { agoText } from '../model/status.ts';
import { stopAgentRun } from '../actions/agentRuns.ts';
import { closeDialog } from '../actions/dialogs.ts';

const KIND_LABEL = { review: 'Review', ask: 'Ask' };

/** The agent's runs going, each with its Stop: what lens started and the reader can end. */
export function RunningDialog() {
  const runs = useLens((state) => state.agentRuns);
  const activities = useLens((state) => state.activities);
  const open = useLens((state) => state.dialog === 'runs-modal');
  return (
    <Modal open={open} onClose={closeDialog} id='runs-modal' part='runs-dialog' width='md' title='Running' closeButton>
      <div data-part='runs' className='-mx-3 grid gap-1'>
        {runs.length === 0 && <Empty icon={<Activity />} title='Nothing is running' />}
        {runs.map((run) => (
          <div
            key={run.id}
            data-run={run.id}
            {...listRow(false, 'grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2')}
          >
            <span className='min-w-0'>
              <b className='block font-semibold text-foreground'>{KIND_LABEL[run.kind]}</b>
              <span className='block truncate text-xs text-faint'>{run.label}</span>
            </span>
            <span className='text-xs text-muted-foreground'>{agoText(Date.now() - run.startedAt)}</span>
            <Button
              data-part='run-stop'
              size='sm'
              disabled={activities.some((activity) => activity.id === 'stop-run-' + run.id)}
              onClick={() => void stopAgentRun(run.id)}
            >
              Stop
            </Button>
          </div>
        ))}
      </div>
    </Modal>
  );
}
