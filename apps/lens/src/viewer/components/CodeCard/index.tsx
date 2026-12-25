import { useCallback, type ReactNode, type Ref, type UIEvent } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Banner } from '@quiver/ui/Banner.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { FoldChips } from '../FoldChips.tsx';
import { OpenInEditor } from '../OpenInEditor.tsx';
import { Crumbs } from './Crumbs.tsx';
import { trackView } from './util.ts';

interface CodeCardProps {
  path: string;
  /** Lines the diff added and removed */
  added: number;
  removed: number;
  /** A word on the change, after the counts, e.g. "formatting only" */
  tag?: string;
  /** A note about the whole file, a strip under the header (ui/Banner, in --risk): its words */
  notice?: ReactNode;
  /** Beside the code: the overview ruler */
  ruler?: ReactNode;
  /** The code's scroll container: a callback ref, called once per body */
  bodyRef?: (body: HTMLDivElement | null) => void;
  onBodyScroll?: (event: UIEvent<HTMLDivElement>) => void;
  children: ReactNode;
}

/**
 * The open file's editor: it fills the pane under the file tabs, as an editor does, with no frame and
 * no tab of its own (the file tabs carry the status). A header with the file's path as a breadcrumb,
 * the lines added and removed and the fold chips, over the code (CodeRows). Its body tracks what's in
 * sight, for the ruler's thumb.
 */
export function CodeCard(props: CodeCardProps) {
  const { path, added, removed, tag, notice, bodyRef } = props;
  const body: Ref<HTMLDivElement> = useCallback(
    (element: HTMLDivElement | null) => {
      bodyRef?.(element);
      return element ? trackView(element) : undefined;
    },
    [bodyRef],
  );
  return (
    // the corners clip the code: the header and the rows stay inside the card
    <div data-part='code-card' className='flex min-h-0 flex-1 flex-col overflow-hidden bg-card'>
      <div
        data-part='code-head'
        className='flex h-8 flex-none items-center gap-2 border-b border-border bg-card pr-3 pl-4 text-xs whitespace-nowrap text-muted-foreground'
      >
        <Crumbs path={path} />
        {(added > 0 || removed > 0) && (
          <span data-part='counts' className='inline-flex flex-none gap-1 font-mono text-xs leading-none'>
            {added > 0 && <span className='text-add'>+{added}</span>}
            {removed > 0 && <span className='text-del'>−{removed}</span>}
          </span>
        )}
        {tag && <Tag>{tag}</Tag>}
        <span className='flex-1' />
        <FoldChips />
        <OpenInEditor />
      </div>
      {notice && (
        <Banner tone='var(--risk)' icon={<TriangleAlert size={14} />} inset alert={false} className='flex-none'>
          {notice}
        </Banner>
      )}
      <div className='flex min-h-0 flex-1'>
        <div
          data-part='code-body'
          className='min-h-0 min-w-0 flex-1 overflow-auto'
          ref={body}
          onScroll={props.onBodyScroll}
        >
          {props.children}
        </div>
        {props.ruler}
      </div>
    </div>
  );
}

/** How many lines the diff removed, over removed blocks. */
export function removedCount(blocks: { lines: string[] }[]): number {
  return blocks.reduce((count, block) => count + block.lines.length, 0);
}
