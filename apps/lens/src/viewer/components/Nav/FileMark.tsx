import type { FileMarkKind } from '../../model/review.ts';
import { SIGNALS } from '../../model/signals.ts';
import { plural } from '../../shared.ts';
import { SignalIcon } from '../SignalIcon.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';

/** What the tooltip says of one kind: the reader's notes and the agent's findings apart, the icon counting both */
function markTip({ kind, notes, findings }: FileMarkKind): string {
  const signal = SIGNALS[kind];
  const theirs =
    findings === 0
      ? null
      : notes > 0
        ? findings + ' from the review'
        : `${findings} ${findings === 1 ? signal.one : signal.many} from the review`;
  return [notes > 0 && plural(notes, kind) + ' of yours', theirs].filter(Boolean).join(', ');
}

/**
 * A file's marks in the tree: each kind's signal icon, as a change's card shows them, counting the
 * reader's notes and the agent's open findings together, and how many past one.
 */
export function FileMark({ kinds }: { kinds: readonly FileMarkKind[] | undefined }) {
  if (!kinds) return null;
  return (
    <span data-part='file-mark' className='inline-flex items-center gap-1'>
      {kinds.map((mark) => {
        const count = mark.notes + mark.findings;
        return (
          <span
            key={mark.kind}
            data-kind={mark.kind}
            className={'sig-' + mark.kind + ' inline-flex items-center gap-1 font-mono text-xs text-(--sig)'}
            {...tipAttrs(markTip(mark))}
          >
            <SignalIcon signal={mark.kind} size={12} />
            {count > 1 && count}
          </span>
        );
      })}
    </span>
  );
}
