// The folded dock: a see-through handle on the pane's bottom edge, a grabber and nothing else, so text it lands on
// still reads through it. A click (or h) brings the composer back up; it springs up as it arrives.
import { useCallback } from 'react';
import { springUp } from '../../../ui/motion.ts';
import { toggleDock } from '../../actions.ts';

export function DockSheet() {
  // stable, so it runs when the handle mounts and not on every render
  const arrive = useCallback((element: HTMLButtonElement | null) => {
    if (element) springUp(element, element.offsetHeight + 4);
  }, []);
  // a grabber on a blur, not a control's look: no primitive draws it
  return (
    <button
      ref={arrive}
      type='button'
      data-part='dock-sheet'
      aria-label='Show the composer'
      aria-expanded={false}
      className='group/sheet pointer-events-auto h-5 w-[160px] cursor-pointer self-center rounded-t-md border border-b-0 border-tone-line-strong [--tone:var(--line-strong)] bg-[color-mix(in_oklab,var(--surface)_55%,transparent)] p-0 shadow-1 backdrop-blur-[14px] backdrop-saturate-150'
      onClick={toggleDock}
    >
      <span
        className='mx-auto mt-2 block h-1 w-[36px] rounded-full bg-line-strong motion-colors group-hover/sheet:bg-muted'
        aria-hidden
      />
    </button>
  );
}
