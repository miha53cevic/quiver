import clsx from 'clsx';
import { Check, CircleDot } from 'lucide-react';
import { fadeIn } from '@quiver/ui/motion.ts';

/** A ref callback returns nothing: React would take the animation for its cleanup */
const fadeInTick = (element: Element | null): void => void fadeIn(element);

interface ViewedBoxProps {
  checked: boolean;
  /** Ticked once, and the code changed since: a dot where the tick was */
  changed?: boolean;
  onToggle: () => void;
}

/** The tick box in the tree's and the summary list's rows: a span, since the rows are buttons. */
export function ViewedBox({ checked, changed, onToggle }: ViewedBoxProps) {
  return (
    <span
      data-part='viewed-box'
      data-changed={changed || undefined}
      className={clsx(
        // shadcn's checkbox, drawn here: it sits in a row that is itself a button, and it has a third state
        'inline-grid size-4 flex-none cursor-pointer place-items-center rounded-sm border border-input motion-colors hover:border-add',
        changed
          ? // ticked once, changed since: dashed in the "modified" color, a dot where the tick was
            'border-dashed border-mod text-mod'
          : 'aria-checked:border-add aria-checked:bg-add aria-checked:text-primary-foreground',
      )}
      role='checkbox'
      aria-checked={checked}
      aria-label='viewed'
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      {changed ? (
        <CircleDot size={10} strokeWidth={3} />
      ) : (
        // the tick fades in as it's ticked; unticking is at once
        checked && <Check ref={fadeInTick} size={12} strokeWidth={3} />
      )}
    </span>
  );
}
