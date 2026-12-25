// The sidebar: the file tree, under how far the review got.

import { update, useLens } from '../../store.ts';
import { navShown } from '../../model/tree.ts';
import { Filter } from './Filter.tsx';
import { Tree } from './Tree/index.tsx';
import { ExplorerHeader } from './ExplorerHeader.tsx';
import { FilesProgress } from './Progress.tsx';

/** On mount, the open file's row in sight */
const revealActive = (nav: HTMLElement | null) =>
  nav?.querySelector('[data-part="file"][data-active]')?.scrollIntoView({ block: 'nearest' });

export function Nav() {
  const { shown, width, navQuery } = useLens((state) => ({
    shown: navShown(state),
    width: state.navWidth,
    navQuery: state.navQuery,
  }));

  return (
    <nav
      id='nav'
      // a row scrolled into sight from below the top stops under the sticky filter, not behind it
      className='group/nav w-[270px] min-w-0 flex-none overflow-x-hidden overflow-y-auto bg-background px-3 pt-4 pb-6 scroll-pt-[calc(calc(var(--spacing)*8)+calc(var(--spacing)*2))] text-xs'
      ref={revealActive}
      style={{ display: shown ? undefined : 'none', width: width ? width + 'px' : undefined }}
    >
      <FilesProgress />
      <ExplorerHeader />
      <Filter
        inputId='file-filter'
        clearId='filter-clear'
        placeholder='Filter files'
        value={navQuery}
        onChange={(query) => update({ navQuery: query })}
      />
      <div id='tree' className='-mx-3'>
        <Tree />
      </div>
    </nav>
  );
}
