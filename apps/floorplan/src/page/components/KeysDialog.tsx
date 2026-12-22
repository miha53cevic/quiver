// The ? dialog: the planner's keys (shared/keys.ts), as lens's ? help lists its own. Its title and Close stay put;
// only the list scrolls (ui/Modal.tsx).
import { Button } from '@quiver/ui/Button.tsx';
import { KeyGroup, KeyGroups, KeyRow } from '@quiver/ui/KeyList.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { KEY_HELP } from '../../shared/keys.ts';
import { showKeys } from '../actions.ts';
import { usePlanner } from '../store.ts';

export function KeysDialog() {
  const open = usePlanner((state) => state.keysOpen);
  return (
    <Modal
      open={open}
      onClose={() => showKeys(false)}
      part='keys'
      title='Keyboard shortcuts'
      description='While no text box has focus, in the plan too.'
      footer={
        <Button data-part='keys-close' onClick={() => showKeys(false)}>
          Close
        </Button>
      }
    >
      <KeyGroups>
        <KeyGroup>
          {KEY_HELP.map((row) => (
            <KeyRow key={row.action} action={row.action} hint={row.hint} keys={row.keys} />
          ))}
        </KeyGroup>
      </KeyGroups>
    </Modal>
  );
}
