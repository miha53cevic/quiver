import type { CSSProperties } from 'react';
import { Brand } from '@quiver/ui/Brand.tsx';
import { Skeleton } from '@quiver/ui/Skeleton.tsx';
import { TopBar, TopBarDivider } from '@quiver/ui/TopBar.tsx';

/** The sidebar's rows: how deep each sits, and its name's length in characters. */
const TREE = [
  [0, 11],
  [1, 19],
  [2, 12],
  [2, 13],
  [2, 15],
  [1, 4],
  [2, 6],
  [2, 9],
  [1, 6],
  [2, 6],
  [0, 4],
  [1, 15],
  [1, 21],
];

/** A stretch of code: each line's indent and length in characters, nothing for an empty line. */
const CODE = [
  [0, 46],
  [0, 39],
  [0, 31],
  [0, 0],
  [0, 51],
  [0, 29],
  [2, 53],
  [2, 44],
  [2, 8],
  [4, 58],
  [6, 34],
  [6, 41],
  [4, 9],
  [2, 2],
  [0, 1],
  [0, 0],
];
const CODE_ROWS = Array.from({ length: 48 }, (_, row) => CODE[row % CODE.length]);

/** The tabs open at first: each name's length in characters */
const TABS = [14, 10];

// where an icon button will be
const ICON_SLOT = 'grid size-8 flex-none place-items-center';
const icons = (count: number) =>
  Array.from({ length: count }, (_, icon) => (
    <span key={icon} className={ICON_SLOT}>
      <Skeleton size='icon' />
    </span>
  ));

/**
 * A review on its way, in the viewer's shape (`App.tsx`): its bar, its sidebar (the progress ring, the filter,
 * the tree), the file tabs over the open file's editor. What is known is real (the name); what the analysis
 * decides (the files, the code) is a placeholder, in the boxes the viewer will fill, so little moves when it does.
 * Its sizes follow the viewer's (Nav, Tree's `indentAt`, Tabs, CodeCard, `.code`'s `--row-h`): change them together.
 */
export function ReviewSkeleton() {
  return (
    <div className='flex min-h-0 flex-1 flex-col overflow-hidden bg-background' data-part='review-skeleton'>
      <TopBar>
        {icons(1)}
        <Brand name='lens' />
        <span className='flex-1' />
        <Skeleton size='sm' width='152px' />
        <span className='flex-1' />
        {icons(2)}
        <TopBarDivider />
        {icons(3)}
      </TopBar>
      <div className='flex min-h-0 flex-1'>
        <div className='flex w-[270px] flex-none flex-col overflow-hidden px-3 pt-4 pb-6 text-xs'>
          <div className='flex items-center gap-3 px-2 pt-1 pb-3'>
            <Skeleton className='size-[40px] rounded-full' />
            <div className='flex flex-col gap-2'>
              <Skeleton width='7ch' className='h-3' />
              <Skeleton width='11ch' />
            </div>
          </div>
          <div className='mb-1 flex h-6 items-center'>
            <Skeleton width='13ch' />
          </div>
          <Skeleton size='md' className='mb-2' />
          <div className='-mx-3'>
            {TREE.map(([depth, length], row) => (
              <div
                key={row}
                // a row's indent and its chevron's room, as Tree's indentAt and TWISTIE
                className='flex h-6 items-center pr-3 pl-[calc(calc(var(--spacing)*7)+var(--depth)*calc(var(--spacing)*3))] font-mono'
                style={{ '--depth': depth } as CSSProperties}
              >
                <Skeleton width={length + 'ch'} />
              </div>
            ))}
          </div>
        </div>
        <div className='flex min-w-0 flex-1 flex-col'>
          <div className='flex h-9 flex-none items-stretch shadow-[inset_0_-1px_0_var(--border)]'>
            {TABS.map((length, tab) => (
              <div
                key={tab}
                className='flex items-center gap-2 border-r border-border px-4 font-mono text-xs first:bg-card first:shadow-[inset_0_1px_0_var(--border)]'
              >
                <Skeleton width='1ch' />
                <Skeleton width={length + 'ch'} />
              </div>
            ))}
          </div>
          <div className='flex min-h-0 flex-1 flex-col overflow-hidden bg-card'>
            <div className='flex h-8 flex-none items-center gap-2 border-b border-border pr-3 pl-4 font-mono text-xs'>
              <Skeleton width='30ch' />
              <Skeleton width='5ch' />
              <span className='flex-1' />
              <Skeleton size='xs' round width='64px' />
              <Skeleton size='xs' round width='80px' />
            </div>
            <div className='flex min-h-0 flex-1'>
              <div className='min-h-0 min-w-0 flex-1 overflow-hidden pt-1 pb-3 font-code text-code/[1.55]'>
                {CODE_ROWS.map(([indent, length], row) => (
                  <div
                    key={row}
                    className='flex h-[1.55em] items-center gap-4 pr-5 pl-4'
                    style={{ '--indent': indent } as CSSProperties}
                  >
                    <span className='flex w-[4ch] flex-none justify-end'>
                      <Skeleton width='2ch' />
                    </span>
                    {length > 0 && <Skeleton className='ml-[calc(var(--indent)*1ch)]' width={length + 'ch'} />}
                  </div>
                ))}
              </div>
              <div className='w-[14px] flex-none border-l border-border bg-[color-mix(in_oklab,var(--muted)_60%,transparent)]' />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
