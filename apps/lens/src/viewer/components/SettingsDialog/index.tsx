import type { KeyboardEvent } from 'react';
import { useLens, type SettingsPage } from '../../store.ts';
import { closeDialog, showSettingsPage } from '../../actions/dialogs.ts';
import { ListRow } from '@quiver/ui/ListRow.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { VIEW_PAGES } from './const.ts';
import { ConfigFoot, ConfigPage } from './ConfigPage.tsx';
import { ViewPages } from './ViewPages.tsx';
import { SettingsFile } from './SettingsFile.tsx';

/**
 * Settings: the view settings a page per section, picked in the rail on the left, and the config in
 * effect apart at its foot. A view setting applies as it changes; the config is read-only.
 */
export function SettingsDialog() {
  const { open, picked, summaryPage } = useLens((state) => ({
    open: state.dialog === 'settings-modal',
    picked: state.settingsPage,
    // without a summary its page would be empty: it leaves the rail
    summaryPage: state.data.summary !== null,
  }));
  const pages: SettingsPage[] = [
    ...VIEW_PAGES.filter(({ id }) => id !== 'summary' || summaryPage).map(({ id }) => id),
    'config',
  ];
  const page = pages.includes(picked) ? picked : pages[0];

  // ↑ / ↓ move through the rail, as through any list of tabs
  const onRailKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = pages[(pages.indexOf(page) + step + pages.length) % pages.length];
    showSettingsPage(next);
    document.getElementById('settings-tab-' + next)?.focus();
  };
  const railRow = (id: SettingsPage, label: string) => (
    <ListRow
      key={id}
      id={'settings-tab-' + id}
      role='tab'
      aria-selected={page === id}
      tabIndex={page === id ? 0 : -1}
      selected={page === id}
      className='px-2 py-1'
      onClick={() => showSettingsPage(id)}
    >
      {label}
    </ListRow>
  );

  return (
    <Modal
      open={open}
      onClose={closeDialog}
      id='settings-modal'
      part='settings-dialog'
      width='lg'
      title='Settings'
      closeButton
      // its controls answer their keys (z, d, l…) while it's shut, and its settings file stays read
      keepMounted
      // the rail and the page side by side, edge to edge under a line: the page scrolls on its own
      bodyClassName='flex-row gap-0 overflow-hidden border-y border-border p-0'
      footer={
        <span className='min-w-0 flex-1 text-xs [overflow-wrap:anywhere] text-faint [&_code]:text-foreground'>
          {page === 'config' ? <ConfigFoot /> : <SettingsFile />}
        </span>
      }
    >
      <div
        data-part='settings-rail'
        role='tablist'
        aria-orientation='vertical'
        aria-label='settings'
        className='flex w-[9.5rem] flex-none flex-col gap-1 border-r border-border p-2'
        onKeyDown={onRailKey}
      >
        {VIEW_PAGES.filter(({ id }) => pages.includes(id)).map(({ id, label }) => railRow(id, label))}
        <span className='flex-1' />
        {railRow('config', 'Config')}
      </div>
      <div
        data-part='settings-body'
        id='settings-body'
        role='tabpanel'
        aria-labelledby={'settings-tab-' + page}
        className='min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pt-4 pb-5 text-sm'
      >
        <ViewPages page={page} />
        <ConfigPage shown={page === 'config'} />
      </div>
    </Modal>
  );
}
