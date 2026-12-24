// Search in files (⌘P): a palette of every match, ↑ / ↓ to pick, ↵ to jump. Its files mode (⌘⇧P)
// matches the files' paths instead, and ↵ opens one.

import { CaseSensitive, Search, WholeWord } from 'lucide-react';
import { useLens } from '../../store.ts';
import { Dialog } from '@base-ui/react/dialog';
import { closeSearch, jumpToHit, moveSearchSelection, openFoundFile, setSearch } from '../../actions/dialogs.ts';
import { cn } from '@quiver/ui/cn.ts';
import { Field } from '@quiver/ui/Field.tsx';
import { DIALOG, SCRIM } from '@quiver/ui/Modal.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { Segmented } from '@quiver/ui/Segmented.tsx';
import { countText, plural } from '../../../cli-app/text.ts';
import { Results } from './Results.tsx';
import { FileResults } from './FileResults.tsx';
import { findFiles, findHits, type FoundFile, type SearchHit } from './util.ts';

// what the mode that isn't on finds: the same array each time, so the selector's answer stays equal
const NO_HITS: SearchHit[] = [];
const NO_FILES: FoundFile[] = [];

export function SearchDialog() {
  const { open, search, hits, found, files } = useLens((state) => ({
    open: state.searchOpen,
    search: state.search,
    hits: state.search.files
      ? NO_HITS
      : findHits(state.search.query, state.search.word, state.search.matchCase, state.data.files, state.hideTests),
    found: state.search.files ? findFiles(state.search.query, state.data.files, state.hideTests) : NO_FILES,
    files: state.data.files,
  }));
  const count = search.files ? found.length : hits.length;

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && closeSearch()}>
      {/* kept in the page while shut: openSearch puts the query in its field before it shows */}
      <Dialog.Portal keepMounted>
        <Dialog.Backdrop className={SCRIM} />
        <Dialog.Popup
          id='search-modal'
          aria-label='Search'
          initialFocus={() => document.getElementById('search-input')}
          // Modal's card and motion, anchored near the top as a palette is, with no header of its own: the query is
          // its title
          className={cn(
            DIALOG,
            'top-[calc(var(--screen-h)*0.07)] max-h-[calc(var(--screen-h)*0.8)] w-[min(720px,calc(var(--screen-w)*0.92))] translate-y-0',
          )}
        >
          {/* the query is the palette's title line: no box around it */}
          <div className='flex flex-none items-center gap-2 border-b border-border py-2 pr-2 pl-4'>
            <Field
              size='lg'
              className='min-w-0 flex-1 rounded-none border-0 bg-transparent px-0'
              icon={<Search size={16} aria-hidden />}
              id='search-input'
              placeholder={search.files ? 'Find a file by its path…' : 'Search in files…'}
              value={search.query}
              onChange={(event) => setSearch({ query: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  moveSearchSelection(event.key === 'ArrowDown' ? 1 : -1, count);
                  event.preventDefault();
                } else if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  if (search.files && found[search.selected] !== undefined)
                    openFoundFile(found[search.selected].fileIndex);
                  else if (!search.files && hits[search.selected]) {
                    jumpToHit(hits[search.selected]);
                  }
                }
              }}
            />
            {/* a path is matched in any case, and a part of a name is what's typed */}
            {!search.files && (
              <>
                <IconButton
                  id='search-word'
                  label='Match whole word'
                  aria-pressed={search.word}
                  onClick={() => setSearch({ word: !search.word })}
                >
                  <WholeWord size={16} />
                </IconButton>
                <IconButton
                  id='search-case'
                  label='Match case'
                  aria-pressed={search.matchCase}
                  onClick={() => setSearch({ matchCase: !search.matchCase })}
                >
                  <CaseSensitive size={16} />
                </IconButton>
              </>
            )}
            <Segmented
              id='search-mode'
              label='Search in'
              value={search.files ? 'files' : 'text'}
              onChange={(mode) => setSearch({ files: mode === 'files' })}
              options={[
                { value: 'text', label: 'Text', id: 'search-mode-text', tip: 'The code', shortcut: '⌘P' },
                { value: 'files', label: 'Files', id: 'search-mode-files', tip: 'The paths', shortcut: '⌘⇧P' },
              ]}
            />
          </div>
          <div
            className='max-h-[calc(var(--screen-h)*0.56)] overflow-y-auto pb-2 [&_.no-match]:px-4 [&_.no-match]:py-3'
            id='search-results'
          >
            {search.files ? (
              <FileResults query={search.query} found={found} selected={search.selected} />
            ) : (
              <Results query={search.query} hits={hits} selected={search.selected} />
            )}
          </div>
          <div className='flex flex-none items-center gap-4 border-t border-border px-4 py-2 text-xs text-faint'>
            <span>
              <Kbd size='sm' combo='↑ ↓' /> move
            </span>
            <span>
              <Kbd size='sm' combo='↵' /> {search.files ? 'open' : 'jump'}
            </span>
            <span>
              <Kbd size='sm' combo='Esc' /> close
            </span>
            <span className='flex-1' />
            <span data-part='search-count'>{countLabel(search.files, hits, found.length, files.length)}</span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The footer's count: how many matches in how many files, or how many files; before a query, the ⌥ click tip. */
function countLabel(filesMode: boolean, hits: SearchHit[], foundCount: number, fileCount: number) {
  if (filesMode) return foundCount > 0 ? plural(foundCount, 'file') + ' of ' + fileCount : null;
  if (hits.length === 0) {
    return (
      <>
        <Kbd size='sm' combo='⌥ click' /> a name in the code to search it
      </>
    );
  }
  return (
    countText(['match', 'matches'], hits.length) +
    ' in ' +
    plural(new Set(hits.map((hit) => hit.fileIndex)).size, 'file')
  );
}
