import { useLens, type SettingsPage } from '../../store.ts';
import { closeDialog, showSettingsPage } from '../../actions/dialogs.ts';
import { SettingsNav, SettingsNavItem } from '@quiver/ui/SettingRow.tsx';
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
  const { open, picked } = useLens((state) => ({
    open: state.dialog === 'settings-modal',
    picked: state.settingsPage,
  }));
  const pages: SettingsPage[] = [...VIEW_PAGES.map(({ id }) => id), 'config'];
  const page = pages.includes(picked) ? picked : pages[0];

  const railRow = (id: SettingsPage, label: string) => (
    <SettingsNavItem key={id} id={'settings-tab-' + id} selected={page === id} onSelect={() => showSettingsPage(id)}>
      {label}
    </SettingsNavItem>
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
        // one height, whether the line has a key in it or not
        <span className='flex min-h-5 min-w-0 flex-1 items-center text-xs [overflow-wrap:anywhere] text-faint [&_code]:text-foreground'>
          {page === 'config' ? <ConfigFoot /> : <SettingsFile />}
        </span>
      }
    >
      <SettingsNav label='settings'>
        {VIEW_PAGES.map(({ id, label }) => railRow(id, label))}
        <span className='flex-1' />
        {railRow('config', 'Config')}
      </SettingsNav>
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
