# @quiver/timings

Records how long each step takes, to help find what's slow.

The times are saved to a file on your computer, and nothing is sent anywhere. Each app's `timings` command shows a report of them.

```ts
import { timingsLog } from '@quiver/timings';
```
