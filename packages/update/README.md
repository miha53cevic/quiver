# @quiver/update

How the apps update themselves.

It checks once a day for a new release, and when you ask. Desktop apps download it when you click, then restart into the new version. Command-line tools use the same check.

```ts
import { latestRelease } from '@quiver/update';
```
