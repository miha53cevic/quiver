// What a settings page and its dialogs are made of: SettingsNav, SettingRow, SettingsTitle; KeyList's groups and rows; Clear
// saved data.
import { useState } from 'react';
import { Button } from '@quiver/ui/Button.tsx';
import type { ClearKindInfo } from '@quiver/ui/clear.ts';
import { ClearDataDialog } from '@quiver/ui/ClearData.tsx';
import { Checkbox } from '@quiver/ui/Choice.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { KeyGroup, KeyGroups, KeyRow } from '@quiver/ui/KeyList.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { SettingRow, SettingsNav, SettingsNavGroup, SettingsNavItem, SettingsTitle } from '@quiver/ui/SettingRow.tsx';
import { Stepper } from '@quiver/ui/Stepper.tsx';
import { Switch } from '@quiver/ui/Switch.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

export function SettingRowSpecimens() {
  const [wrap, setWrap] = useState(true);
  const [size, setSize] = useState(13);
  const [name, setName] = useState('main');
  const [everywhere, setEverywhere] = useState(false);
  const [page, setPage] = useState('general');
  const navItem = (id: string, label: string) => (
    <SettingsNavItem id={'sandbox-settings-' + id} selected={page === id} onSelect={() => setPage(id)}>
      {label}
    </SettingsNavItem>
  );
  return (
    <Panel>
      <Specimen wide label='SettingsNav: the pages at the side, in groups (↑ ↓ move), a page beside it'>
        <div className='flex h-[200px] w-full max-w-[640px] rounded-md ring-1 ring-foreground/10'>
          <SettingsNav label='Settings' className='text-xs'>
            <SettingsNavGroup>App</SettingsNavGroup>
            {navItem('general', 'General')}
            {navItem('updates', 'Updates')}
            <SettingsNavGroup>This repository</SettingsNavGroup>
            {navItem('repo', 'storefront')}
          </SettingsNav>
          <div role='tabpanel' aria-labelledby={'sandbox-settings-' + page} className='min-w-0 flex-1 p-4'>
            <SettingsTitle>{page}</SettingsTitle>
          </div>
        </div>
      </Specimen>
      <Specimen
        wide
        label='a page: its title, then rows — a switch (its label works it), a key, a hint, stacked controls, disabled'
      >
        <div className='w-full max-w-[640px]'>
          <SettingsTitle>Editor</SettingsTitle>
          <SettingRow label='Wrap lines' htmlFor='sandbox-wrap' hint='Long lines fold at the window’s edge.'>
            <Kbd combo='⌥Z' />
            <Switch id='sandbox-wrap' checked={wrap} onChange={setWrap} />
          </SettingRow>
          <SettingRow label='Text size' hint='default 13px' hintId='sandbox-size-hint'>
            <Stepper
              label='Text size'
              value={size + 'px'}
              lessLabel='Smaller'
              moreLabel='Larger'
              atMin={size === 10}
              atMax={size === 18}
              onStep={(delta) => setSize(size + delta)}
            />
          </SettingRow>
          <SettingRow label='Default branch' hint='What new work starts from.' stack>
            <Field
              size='sm'
              className='w-[220px]'
              mono
              aria-label='Default branch'
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <Checkbox checked={everywhere} onChange={setEverywhere} className='text-xs'>
              in every project
            </Checkbox>
          </SettingRow>
          <SettingRow label='Sync' hint='Decided by your organization.' disabled>
            <Switch label='Sync' checked disabled onChange={() => {}} />
          </SettingRow>
          <SettingRow label='A setting with no hint'>
            <Switch label='A setting with no hint' checked={false} onChange={() => {}} />
          </SettingRow>
        </div>
      </Specimen>
    </Panel>
  );
}

export function KeyListSpecimens() {
  return (
    <Panel>
      <Specimen
        wide
        label='groups side by side when there’s room: the one you’re in, a badge, a hint, keys that do the same, ⇧ for a capital'
      >
        <div className='w-full max-w-[760px]'>
          <KeyGroups>
            <KeyGroup id='list' label='The list' here>
              <KeyRow action='Next item / previous item' keys={['j', 'k']} />
              <KeyRow action='Open it' keys={['↵']} />
              <KeyRow action='Previous change' keys={['N']} hint='since the last visit' />
              <KeyRow action='Select all' keys={['⌘A', 'Ctrl A']} />
            </KeyGroup>
            <KeyGroup id='editor' label='The editor' badges={<Tag>while editing</Tag>}>
              <KeyRow action='Save' keys={['⌘S']} />
              <KeyRow action='Wrap lines' keys={['⌥Z']} badges={<Tag className='ml-2'>new</Tag>} />
              <KeyRow action='These keys' keys={['?']} />
            </KeyGroup>
          </KeyGroups>
        </div>
      </Specimen>
      <Specimen wide label='one group, no heading (a short list)'>
        <div className='w-full max-w-[420px]'>
          <KeyGroups>
            <KeyGroup>
              <KeyRow action='Send' keys={['⌘↵', 'Ctrl ↵']} hint='from anywhere' />
              <KeyRow action='Close' keys={['Esc']} />
            </KeyGroup>
          </KeyGroups>
        </div>
      </Specimen>
    </Panel>
  );
}

/** Every kind of row the dialog has: two scopes, one, nothing saved, a warning when ticked */
const CLEAR_KINDS: ClearKindInfo[] = [
  {
    id: 'summaries',
    label: 'Summaries',
    unit: ['summary', 'summaries'],
    plans: {
      this: { count: 4, paths: ['.app/summary/feat-search/'] },
      all: { count: 12, paths: ['.app/summary/'] },
    },
    warning: 'A summary being written now stops.',
  },
  {
    id: 'timings',
    label: 'Timings',
    unit: ['timing', 'timings'],
    plans: { all: { count: 214, paths: ['~/.app/timings.jsonl'] } },
    warning: null,
  },
  {
    id: 'notes',
    label: 'Notes',
    unit: ['note', 'notes'],
    plans: { this: { count: 0, paths: [] }, all: { count: 0, paths: [] } },
    warning: null,
  },
];

export function ClearDataSpecimens() {
  const [open, setOpen] = useState<'idle' | 'busy' | null>(null);
  const [opened, setOpened] = useState(0);
  const show = (how: 'idle' | 'busy') => {
    setOpened((count) => count + 1);
    setOpen(how);
  };
  return (
    <Panel>
      <Specimen label='a kind with two scopes (a Segmented, both counts), one with one, one with nothing saved; a warning once ticked; what goes, listed'>
        <Button onClick={() => show('idle')}>Clear saved data…</Button>
      </Specimen>
      <Specimen label='a clear on its way: Clear waits'>
        <Button onClick={() => show('busy')}>Clear saved data… (busy)</Button>
      </Specimen>
      <ClearDataDialog
        open={open !== null}
        onClose={() => setOpen(null)}
        opened={opened}
        kinds={CLEAR_KINDS}
        scopeLabels={{ this: 'This review', all: 'All reviews' }}
        note='Settings stay.'
        busy={open === 'busy'}
        onClear={() => setOpen(null)}
      />
    </Panel>
  );
}
