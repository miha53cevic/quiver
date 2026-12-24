// An image on its own, as big as the window allows (fit, never upscaled), over the dimmed page, with × in its corner.
// Base UI's Dialog with Modal's scrim (SCRIM) and a fade of its own, and none of Modal's header, body or footer: Esc, ×,
// or a click on the dim closes it. As Modal, the image stays until the fade has played.
import { Dialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import { useRef } from 'react';
import { IconButton } from './IconButton.tsx';
import { SCRIM } from './Modal.tsx';

// it only fades: a picture zooming would read as moving
const PICTURE =
  'fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0';

/** `src`: the image shown, null when closed */
export function Lightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  // the image shown: src while open, the last one through the exit
  const shown = useRef(src);
  if (src) shown.current = src;
  return (
    <Dialog.Root open={src !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop data-part='scrim' className={SCRIM} />
        <Dialog.Popup data-part='lightbox' aria-label='Image' className={PICTURE}>
          <img
            src={shown.current ?? undefined}
            alt=''
            className='block max-h-[calc(var(--screen-h)*0.85)] max-w-[calc(var(--screen-w)-64px)] rounded-md object-contain shadow-lg'
          />
          {/* raised over the picture: the hover tint over its own surface, as Button's, so it stays opaque */}
          <Dialog.Close
            render={
              <IconButton
                size='sm'
                data-part='lightbox-close'
                label='Close'
                tip={false}
                className='absolute top-2 right-2 bg-popover text-foreground shadow-md not-disabled:not-aria-pressed:hover:[background:linear-gradient(var(--accent),var(--accent)),var(--popover)]'
              />
            }
          >
            <X size={15} />
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
