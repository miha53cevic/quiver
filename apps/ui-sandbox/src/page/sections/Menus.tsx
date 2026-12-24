// Menus: one under its button (Menu), the theme's (ThemeMenu), and one at a right-click (MenuPanel + afterPress).
import { useState } from 'react';
import { Copy, Mic, MoreHorizontal, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { SUGGESTED_THEMES, themeNamed } from '@quiver/theme';
import {
  afterPress,
  Menu,
  MenuItem,
  MenuPanel,
  MenuSection,
  MenuSeparator,
  MenuSwitch,
  type MenuPoint,
} from '@quiver/ui/Menu.tsx';
import { ThemeMenu } from '@quiver/ui/ThemeMenu.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

const THEMES = SUGGESTED_THEMES.map((name) => ({ name, bg: themeNamed(name).bg, accent: themeNamed(name).accent }));

export function MenuSpecimens() {
  const [wrap, setWrap] = useState(true);
  const [whitespace, setWhitespace] = useState(false);
  const [theme, setTheme] = useState('github-light');
  const [picked, setPicked] = useState('');
  const [mic, setMic] = useState('default');
  const [at, setAt] = useState<MenuPoint | null>(null);
  return (
    <Panel>
      <Specimen label='under its button: a section, switches, items with keys and hints, danger, disabled'>
        <Menu id='sample-more' label='More' trigger={<MoreHorizontal size={16} />} align='start'>
          <MenuSection title='Show'>
            <MenuSwitch shortcut='w' checked={wrap} onChange={setWrap}>
              Wrap lines
            </MenuSwitch>
            <MenuSwitch checked={whitespace} onChange={setWhitespace} disabled>
              Whitespace (decided by the config)
            </MenuSwitch>
          </MenuSection>
          <MenuSeparator />
          <MenuItem icon={<RefreshCw size={14} />} shortcut='r' onSelect={() => {}}>
            Refresh
          </MenuItem>
          <MenuItem icon={<Copy size={14} />} hint='3 files' onSelect={() => {}}>
            Copy paths
          </MenuItem>
          <MenuItem icon={<Pencil size={14} />} disabled onSelect={() => {}}>
            Rename (nothing picked)
          </MenuItem>
          <MenuItem icon={<Trash2 size={14} />} danger onSelect={() => {}}>
            Delete the project
          </MenuItem>
        </Menu>
      </Specimen>
      <Specimen label='one of a few, picked here (checked): a tick at the picked row’s end'>
        <Menu id='sample-mic' label='Microphone' trigger={<Mic size={16} />} align='start'>
          <MenuSection title='Microphone'>
            {[
              ['default', 'System default'],
              ['airpods', 'AirPods Pro'],
              ['studio', 'Studio Display Microphone'],
            ].map(([id, name]) => (
              <MenuItem key={id} checked={mic === id} data={{ 'data-mic': id }} onSelect={() => setMic(id)}>
                {name}
              </MenuItem>
            ))}
          </MenuSection>
        </Menu>
      </Specimen>
      <Specimen label="ThemeMenu: the page's theme on its button, checked in the list">
        <ThemeMenu id='sample-theme-btn' theme={theme} themes={THEMES} onPick={setTheme} />
      </Specimen>
      <Specimen label='MenuPanel at a right-click (afterPress)'>
        <div
          data-part='context-target'
          className='grid h-[72px] w-[220px] place-items-center rounded-md border border-dashed border-input text-xs text-muted-foreground'
          onContextMenu={(event) => {
            event.preventDefault();
            const point = { x: event.clientX, y: event.clientY };
            afterPress(() => setAt(point));
          }}
        >
          {picked ? 'Picked: ' + picked : 'Right-click here'}
        </div>
        <MenuPanel
          id='sample-context'
          open={at !== null}
          onOpenChange={(open) => !open && setAt(null)}
          anchor={at}
          className='w-[220px]'
        >
          <MenuItem icon={<Copy size={14} />} onSelect={() => setPicked('Copy')}>
            Copy
          </MenuItem>
          <MenuItem icon={<Trash2 size={14} />} danger onSelect={() => setPicked('Delete')}>
            Delete
          </MenuItem>
        </MenuPanel>
      </Specimen>
    </Panel>
  );
}
