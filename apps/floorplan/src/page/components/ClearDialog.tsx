// ⋯ → Clear saved data…: what floorplan keeps (cli/clear.ts), read as it opens (@quiver/ui's dialog).
import type { ClearScope } from '@quiver/ui/clear.ts';
import { ClearDataDialog } from '@quiver/ui/ClearData.tsx';
import { clearData, closeClear } from '../actions.ts';
import { usePlanner } from '../store.ts';

const SCOPE_LABELS: Record<ClearScope, string> = { this: 'This plan', all: 'All' };

export function ClearDialog() {
  const info = usePlanner((state) => state.clearInfo);
  const busy = usePlanner((state) => state.busy);
  return (
    <ClearDataDialog
      open={info !== null}
      onClose={closeClear}
      opened={info?.opened ?? 0}
      kinds={info?.kinds ?? []}
      scopeLabels={SCOPE_LABELS}
      note='Settings and open plans stay.'
      busy={busy}
      onClear={(picks) => void clearData(picks)}
    />
  );
}
