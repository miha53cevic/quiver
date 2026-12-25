import type { KeyGroup, KeyHelp } from './const.ts';

/**
 * A row matches when the filter is in its words, or names one of its keys: "j" finds j, not every
 * action with a j in it. Capitals count, as N and n are different keys.
 */
function matches(row: KeyHelp, group: KeyGroup, query: string): boolean {
  if (query === '') return true;
  const words = [row.action, row.hint ?? '', group.label].join(' ').toLowerCase();
  if (query.length > 1 && words.includes(query.toLowerCase())) return true;
  return row.keys.some((combo) => combo === query || combo.toLowerCase().split(/\s+/).includes(query.toLowerCase()));
}

/** What the ? help shows: the groups cut down to what the filter matches, each with only the rows that match. */
export function keysShown(
  all: KeyGroup[],
  { editorLayout, query }: { editorLayout: boolean; query: string },
): KeyGroup[] {
  const wanted = query.trim();
  return all
    .map((group) => ({
      ...group,
      keys: group.keys
        .map((row) => (editorLayout ? { ...row, ...row.withEditor } : row))
        .filter((row) => matches(row, group, wanted)),
    }))
    .filter((group) => group.keys.length > 0);
}
