// bun run app:icons: the app's icon files from its icon.png (@quiver/desktop's makeIcons).
import { resolve } from 'node:path';
import { makeIcons } from '@quiver/desktop/icons';

makeIcons(resolve(import.meta.dirname, '..', 'src', 'desktop', 'icons'));
