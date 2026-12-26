// Preloaded before every test file (bunfig.toml): the reader's own folder (~/.lens, settings.ts)
// is a fresh temp folder, so no test reads or writes the real one. Child processes inherit it.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.LENS_HOME = mkdtempSync(join(tmpdir(), 'lens-home-'));
// and Settings' reveal leaves Finder / Explorer closed (review/settings.ts)
process.env.LENS_NO_REVEAL = '1';
// and the server doesn't start its highlight threads ahead of time: the fixtures' diffs never use
// them, and each start is seconds of CPU across the parallel run (render/highlightPool.ts)
process.env.LENS_NO_HIGHLIGHT_WARM = '1';
