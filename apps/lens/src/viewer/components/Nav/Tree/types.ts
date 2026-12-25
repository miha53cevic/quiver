import type { ViewFile } from '../../../shared.ts';
import type { FileMarkKind } from '../../../model/review.ts';

export interface TreeContext {
  filter: string;
  closedDirs: ReadonlySet<string>;
  active: number;
  files: ViewFile[];
  viewedFiles: ReadonlySet<string>;
  /** By path: the reader's notes and the agent's open findings (fileMarkKinds) */
  marks: ReadonlyMap<string, readonly FileMarkKind[]>;
}
