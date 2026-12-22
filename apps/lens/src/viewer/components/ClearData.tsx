import type { ClearScope } from '@quiver/ui/clear.ts';
import { ClearDataDialog } from '@quiver/ui/ClearData.tsx';
import { useLens } from '../store.ts';
import { isBusy } from '../model/status.ts';
import { clearData } from '../actions/clear.ts';
import { closeDialog } from '../actions/dialogs.ts';

const SCOPE_LABELS: Record<ClearScope, string> = { this: 'This review', all: 'All reviews' };

/** ⋯ → Clear saved data…: what lens keeps (src/cli-app/clear.ts), read as it opens. */
export function ClearData() {
  const info = useLens((state) => state.clearInfo);
  const open = useLens((state) => state.dialog === 'clear-modal');
  const busy = useLens((state) => isBusy(state, 'clear'));
  return (
    <ClearDataDialog
      id='clear-modal'
      open={open}
      onClose={closeDialog}
      opened={info?.opened ?? 0}
      kinds={info?.kinds ?? []}
      scopeLabels={SCOPE_LABELS}
      note='Settings stay.'
      busy={busy}
      onClear={(picks) => void clearData(picks)}
    />
  );
}
