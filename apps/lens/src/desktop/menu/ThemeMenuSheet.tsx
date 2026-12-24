import { MenuPanel } from '@quiver/ui/Menu.tsx';
import { ThemeList } from '@quiver/ui/ThemeMenu.tsx';
import { useMenu } from './store.ts';

/**
 * The strip's theme menu: the viewer's (ui/ThemeMenu), whose button is in the strip's page. Open while the menu's store
 * has a place for it: its top right corner where the strip's button is. Esc or a click outside closes it.
 */
export function ThemeMenuSheet() {
  const menu = useMenu((store) => store.menu);
  if (!menu?.at) return null;
  const { at } = menu;
  return (
    <MenuPanel
      id='theme-menu'
      open
      anchor={{ x: at.right, y: at.top }}
      align='end'
      className='w-[240px]'
      onOpenChange={(isOpen) => {
        if (!isOpen) window.lensApp.menu.close();
      }}
    >
      <ThemeList theme={menu.theme.name} themes={menu.themes} onPick={(name) => window.lensApp.menu.pick(name)} />
    </MenuPanel>
  );
}
