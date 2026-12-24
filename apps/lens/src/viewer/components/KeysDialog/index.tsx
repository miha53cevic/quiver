import { useState } from 'react';
import { Search } from 'lucide-react';
import { useLens } from '../../store.ts';
import { closeDialog } from '../../actions/dialogs.ts';
import { Field } from '@quiver/ui/Field.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { KeyGroup as KeyGroupBox, KeyGroups, KeyRow } from '@quiver/ui/KeyList.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { KEY_GROUPS, type KeyGroup } from './const.ts';
import { keysShown } from './util.ts';

function Group({ group, here }: { group: KeyGroup; here: boolean }) {
  return (
    <KeyGroupBox id={group.id} label={group.label} here={here} badges={group.diff && <Tag>diff only</Tag>}>
      {group.keys.map((row) => (
        <KeyRow
          key={row.keys.join()}
          action={row.action}
          hint={row.hint}
          badges={row.diff && <Tag className='ml-2'>diff</Tag>}
          keys={row.keys}
        />
      ))}
    </KeyGroupBox>
  );
}

/**
 * The ? help: every shortcut on one page, in groups, the reader's view first. Typing filters, by its
 * words or by a key itself.
 */
export function KeysDialog() {
  const { open, view, hasSummary, editorLayout } = useLens((state) => ({
    open: state.dialog === 'keys-modal',
    view: state.view,
    hasSummary: !!state.data.summary,
    editorLayout: state.editorLayout,
  }));
  const [query, setQuery] = useState('');
  const { groups, here } = keysShown(KEY_GROUPS, { view, hasSummary, editorLayout, query });

  return (
    <Modal
      open={open}
      onClose={() => {
        closeDialog();
        setQuery('');
      }}
      id='keys-modal'
      part='keys-dialog'
      width='lg'
      title='Keyboard shortcuts'
      closeButton
      // in the header, not the body: the keys scroll under the filter, not with it
      bar={
        <div data-part='keys-filter-bar' className='pt-2'>
          <Field
            data-autofocus
            id='keys-filter'
            icon={<Search size={14} />}
            placeholder='Filter by a word or a key'
            aria-label='Filter shortcuts'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={query ? () => setQuery('') : undefined}
            clearLabel='Clear the filter'
          />
        </div>
      }
      bodyClassName='block text-sm'
    >
      {groups.length === 0 ? (
        <div className='no-match'>no shortcut matches</div>
      ) : (
        <KeyGroups>
          {groups.map((group) => (
            <Group key={group.id} group={group} here={group.id === here} />
          ))}
        </KeyGroups>
      )}
    </Modal>
  );
}
