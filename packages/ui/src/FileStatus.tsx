/** How a change in git left a file: what a diff, a commit or the working tree says of it. */
export type FileStatus = 'added' | 'modified' | 'deleted' | 'renamed' | 'excluded';

const TONES: Record<FileStatus, string> = {
  added: '[--tone:var(--add)]',
  modified: '[--tone:var(--mod)]',
  deleted: '[--tone:var(--del)]',
  renamed: '[--tone:var(--ren)]',
  excluded: '[--tone:var(--faint)]',
};

const LETTERS: Record<FileStatus, string> = { added: 'A', modified: 'M', deleted: 'D', renamed: 'R', excluded: '⊘' };

/**
 * The status as one colored letter: the tree's rows and the tabs. `letter` shows git's own in its place (sprig's C for
 * copied, U for untracked), the status still picking the color.
 */
export function StatusLetter({ status, letter }: { status: FileStatus; letter?: string }) {
  return (
    <span
      data-part='status-letter'
      data-status={status}
      className={
        'inline-block w-[12px] flex-none text-center font-mono text-xs leading-none font-semibold text-tone ' +
        TONES[status]
      }
    >
      {letter ?? LETTERS[status]}
    </span>
  );
}
