import { Minus, Plus } from 'lucide-react';
import { IconButton } from './IconButton.tsx';
import { tipAttrs } from './Tip.tsx';

interface StepperProps {
  id?: string;
  /** What is being set: the group's accessible name */
  label: string;
  /** The value as the reader sees it: "12px" */
  value: string;
  /** What the two buttons do, for a screen reader: "Smaller", "Larger" */
  lessLabel: string;
  moreLabel: string;
  /** The value is the first or the last there is: that button is off */
  atMin?: boolean;
  atMax?: boolean;
  onStep: (delta: -1 | 1) => void;
  /** The value is also a button that goes back to the default (the UI size's 100%): its label says where */
  home?: { label: string; onClick: () => void };
}

/** A value among many in a row, one step at a time (the code's size), on the Segmented's track so the two sit together in a menu. A few values are a Segmented. */
export function Stepper({ id, label, value, lessLabel, moreLabel, atMin, atMax, onStep, home }: StepperProps) {
  const shown = (
    <output className='min-w-[5ch] text-center text-sm text-text tabular-nums' aria-live='polite'>
      {value}
    </output>
  );
  return (
    <div
      data-part='stepper'
      className='inline-flex h-control-sm flex-none items-center gap-1 rounded-full bg-surface-2 px-1'
      id={id}
      role='group'
      aria-label={label}
    >
      <IconButton label={lessLabel} size='xs' disabled={atMin} onClick={() => onStep(-1)}>
        <Minus size={13} />
      </IconButton>
      {home ? (
        <button
          type='button'
          data-part='stepper-home'
          aria-label={home.label}
          {...tipAttrs(home.label)}
          className='flex h-control-xs items-center rounded-full px-1 hover:bg-hover-bg'
          onClick={home.onClick}
        >
          {shown}
        </button>
      ) : (
        shown
      )}
      <IconButton label={moreLabel} size='xs' disabled={atMax} onClick={() => onStep(1)}>
        <Plus size={13} />
      </IconButton>
    </div>
  );
}
