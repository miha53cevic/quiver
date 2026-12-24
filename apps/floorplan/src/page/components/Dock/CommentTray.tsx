// The comments queued for the next send, numbered as their pins in the plan are: a list inside the
// composer's card, folded until its comments chip unfolds it. A row opens its comment in the composer to
// edit, × removes it. The one being edited has none: the composer has Delete for that, and its mode chip's
// × (back to the message) sits just below, where a second × would read as the same thing.
import { Paperclip, X } from 'lucide-react';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { cn } from '@quiver/ui/cn.ts';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { removeComment, startEdit } from '../../actions.ts';
import { usePlanner } from '../../store.ts';

/** A comment's number, as its pin shows it */
const PinNumber = ({ n, className }: { n: number; className?: string }) => (
  <span
    className={cn(
      'grid size-4 flex-none place-items-center rounded-full rounded-bl-none bg-primary text-xs font-bold text-primary-foreground',
      className,
    )}
  >
    {n}
  </span>
);

/** The queued comments, at the top of the composer's card while its comments chip has them unfolded */
export function CommentList() {
  const queue = usePlanner((state) => state.view?.state.queue);
  const open = usePlanner((state) => state.trayOpen);
  const editing = usePlanner((state) => state.editing?.id);
  if (!open || !queue?.length) return null;
  return (
    <div
      data-part='tray'
      aria-label='Comments that go with your next send'
      className='relative flex max-h-[160px] flex-none flex-col overflow-y-auto border-b border-border py-1'
    >
      {queue.map((comment, at) => (
        <div
          key={comment.id}
          data-part='queued-comment'
          data-comment-id={comment.id}
          data-editing={editing === comment.id || undefined}
          className='flex items-center gap-2 py-1 pr-3 pl-4 text-xs data-editing:bg-accent'
        >
          <PinNumber n={at + 1} />
          <span className='max-w-[30%] flex-none truncate text-muted-foreground'>{comment.target.label}</span>
          <TextLink
            quiet
            icon={null}
            data-part='edit-comment'
            className='block flex-1 truncate'
            onClick={() => startEdit(comment.id)}
          >
            {comment.text}
          </TextLink>
          {comment.attachments?.length ? (
            <span
              data-part='comment-attachments'
              aria-label={`${comment.attachments.length} attached`}
              className='inline-flex flex-none items-center gap-1 text-xs text-muted-foreground'
            >
              <Paperclip size={12} />
              {comment.attachments.length}
            </span>
          ) : null}
          {editing === comment.id ? (
            <span aria-hidden className='size-6 flex-none' />
          ) : (
            <IconButton
              size='xs'
              label='Remove comment'
              tip={false}
              data-part='remove-comment'
              onClick={() => void removeComment(comment.id)}
            >
              <X size={12} />
            </IconButton>
          )}
        </div>
      ))}
      {/* a removed comment's ghost drops away here, over where it stood (removeComment) */}
      <div data-part='comment-ghosts' aria-hidden className='pointer-events-none absolute inset-0' />
    </div>
  );
}
