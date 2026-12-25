// Clear saved data: the ⋯ menu's dialog. Its kinds are the server's (src/cli-app/clear.ts): the
// browser keeps nothing, so everything there is to clear is on disk.

import type { ClearRequest } from '../../cli-app/api/contract.ts';
import type { ClearScope } from '@quiver/ui/clear.ts';
import { getState, panelState, update } from '../store.ts';
import { countText } from '../../cli-app/text.ts';
import { closeDialog } from './dialogs.ts';
import { api, noteDone, tracked } from './status.ts';

/** Reads what each kind holds now, then shows the dialog. */
export async function openClearData(): Promise<void> {
  await tracked(
    { id: 'clear-info', label: 'Reading what lens keeps…', failed: "Couldn't read what lens keeps" },
    async () => {
      const info = await api('GET /api/clear');
      update({ clearInfo: { ...info, opened: Date.now() }, dialog: 'clear-modal' });
    },
  );
}

/** Clears the picked kinds, each in its scope; the server says what went. */
export async function clearData(picks: Record<string, ClearScope>): Promise<void> {
  if (Object.keys(picks).length === 0) return;
  await tracked({ id: 'clear', label: 'Clearing…', failed: "Couldn't clear it" }, async () => {
    const body: ClearRequest = { picks };
    const answer = await api('POST /api/clear', { body });
    update((state) => ({
      summaryDot: false,
      data: answer.summary ? { ...state.data, summary: answer.summary } : state.data,
      // "this review" or "all": either way the open review's are gone
      ...(answer.cleared.notes && { notes: [], noteDraft: null }),
      ...(answer.cleared.marks && { viewedFiles: new Set(), concernMarks: new Map() }),
      // the panel's place in this repository: Settings' default dock again
      ...(answer.cleared.view && panelState(state.data.view, {})),
    }));
    const said = (getState().clearInfo?.kinds ?? []).flatMap((kind) => {
      const plan = answer.cleared[kind.id];
      return plan ? [kind.label.toLowerCase() + ' (' + countText(kind.unit, plan.count) + ')'] : [];
    });
    closeDialog();
    noteDone('Cleared ' + said.join(' and '));
  });
}
