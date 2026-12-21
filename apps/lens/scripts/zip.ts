// bun run app:zip: the packed app (bun run app:dist), zipped as the release attaches it to release/
// (@quiver/desktop's zipApp).
import { resolve } from 'node:path';
import { zipApp } from '@quiver/desktop/zip';
import { APP } from '../src/desktop/shared/release.ts';

console.log(zipApp(APP, resolve(import.meta.dirname, '..', 'release')));
