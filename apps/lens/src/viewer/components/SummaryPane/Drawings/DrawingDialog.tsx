import type { ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';

/** The button in a drawing card's head that opens it big. */
export function ExpandButton({ onExpand }: { onExpand: () => void }) {
  return (
    <IconButton data-part='drawing-expand' label='Expand' size='xs' onClick={onExpand}>
      <Maximize2 size={14} />
    </IconButton>
  );
}

interface DrawingDialogProps {
  title: string;
  stale: boolean;
  /** In its head, after the title: the card's Before / Now */
  controls?: ReactNode;
  /** Under the drawing: the card's unit chips or step kinds */
  footer: ReactNode;
  /** It closed (Esc, ✕, a click on the dim around it): the card unmounts it */
  onClose: () => void;
  children: ReactNode;
}

/**
 * A preview or sequence, big: most of the window, the page dimmed around it. Mounted only while
 * open, so a card loads its preview once; it opens itself as it mounts.
 */
export function DrawingDialog({ title, stale, controls, footer, onClose, children }: DrawingDialogProps) {
  return (
    <Modal
      open
      onClose={onClose}
      part='drawing-dialog'
      width='full'
      title={title}
      closeButton
      titleEnd={
        <>
          {stale && (
            <span data-part='drawing-stale' className='text-xs text-mod'>
              code changed since
            </span>
          )}
          <span className='flex-1' />
          {controls}
        </>
      }
      // the drawing on the page's own color, edge to edge under the header's line
      bodyClassName='gap-0 border-y border-border bg-background p-4'
      footer={<div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2'>{footer}</div>}
    >
      {children}
    </Modal>
  );
}
