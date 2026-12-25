// The panel's Drawings tab: one of the agent's drawings at the panel's whole width, the others as
// buttons in a row over it. The row scrolls sideways with no scrollbar over its buttons, as the file
// tabs do; a mouse's wheel moves it.

import type { ReactNode } from 'react';
import { Image, ListTree, Workflow } from 'lucide-react';
import { useLens } from '../../store.ts';
import { type Drawing, openDrawing, reviewDrawings } from '../../model/review.ts';
import { showDrawing } from '../../actions/agentReview.ts';
import { PreviewCard } from './Drawings/PreviewCard.tsx';
import { SequenceCard } from './Drawings/SequenceCard.tsx';
import { Algorithm } from './Algorithm/index.tsx';
import { Button } from '@quiver/ui/Button.tsx';

const KIND_ICON: Record<Drawing['kind'], ReactNode> = {
  preview: <Image size={12} />,
  sequence: <Workflow size={12} />,
  algorithm: <ListTree size={12} />,
};

export function Drawings() {
  const { drawings, shown } = useLens((state) => ({ drawings: reviewDrawings(state), shown: openDrawing(state) }));
  if (!shown) return null;
  return (
    <div data-part='review-drawings' className='flex flex-col'>
      {drawings.length > 1 && (
        <div
          data-part='drawing-picker'
          className='flex flex-none items-center gap-1 overflow-x-auto px-3 pt-2 whitespace-nowrap [scrollbar-width:none]'
          // a mouse's wheel turns only up and down: here it moves the buttons sideways
          onWheel={(event) => {
            if (event.deltaX === 0) event.currentTarget.scrollLeft += event.deltaY;
          }}
        >
          {drawings.map((drawing) => (
            <Button
              key={drawing.id}
              size='xs'
              variant='ghost'
              data-drawing={drawing.id}
              aria-pressed={drawing.id === shown.id}
              className='flex-none aria-pressed:bg-muted aria-pressed:font-medium'
              onClick={() => showDrawing(drawing.id)}
            >
              <span className='text-muted-foreground'>{KIND_ICON[drawing.kind]}</span> {drawing.title}
            </Button>
          ))}
        </div>
      )}
      {/* keyed: another drawing starts afresh (its moment, its outline) */}
      <div key={shown.id} data-part='drawing-shown' data-drawing={shown.id} className='p-3'>
        {shown.kind === 'preview' && <PreviewCard preview={shown.preview} />}
        {shown.kind === 'sequence' && <SequenceCard sequence={shown.sequence} />}
        {shown.kind === 'algorithm' && <Algorithm algorithm={shown.algorithm} />}
      </div>
    </div>
  );
}
