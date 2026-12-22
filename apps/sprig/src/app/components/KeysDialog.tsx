// Help → Keyboard Shortcuts (and Settings' row): every key sprig has, from one table (shared/keys.ts).

import { KeyGroup, KeyGroups, KeyRow } from '@quiver/ui/KeyList.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { KEY_GROUPS } from '../../shared/keys.ts';
import { update, useStore } from '../store.ts';

export function KeysDialog() {
  const open = useStore((state) => state.keysOpen);
  return (
    <Modal
      open={open}
      onClose={() => update({ keysOpen: false })}
      part='keys'
      width='lg'
      title='Keyboard shortcuts'
      closeButton
    >
      <KeyGroups>
        {KEY_GROUPS.map((group) => (
          <KeyGroup key={group.label} label={group.label}>
            {group.keys.map((entry) => (
              <KeyRow key={entry.action} action={entry.action} hint={entry.hint} keys={entry.keys} />
            ))}
          </KeyGroup>
        ))}
      </KeyGroups>
    </Modal>
  );
}
