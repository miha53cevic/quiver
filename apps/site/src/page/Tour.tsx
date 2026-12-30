import clsx from 'clsx';
import { useState } from 'react';
import type { Shot } from './content.ts';

interface PicturesProps {
  shots: Shot[];
  /** Which one shows: an index into shots */
  shown: number;
  /** The page's first picture: loaded at once, the rest as they come near */
  eager?: boolean;
}

/** An app's pictures, stacked so changing one moves nothing. A phone crops each to the part it's about: a whole window
 *  is unreadable there. */
function Pictures({ shots, shown, eager = false }: PicturesProps) {
  return (
    <div data-part='pictures' className='grid overflow-hidden rounded-xl bg-card shadow-xl ring-1 ring-foreground/10'>
      {shots.map((shot, index) => (
        <img
          key={shot.id}
          src={`shots/${shot.id}.webp`}
          alt={shot.alt}
          width={1200}
          height={750}
          loading={eager && index === 0 ? 'eager' : 'lazy'}
          aria-hidden={index !== shown}
          style={{ objectPosition: shot.focus, transformOrigin: shot.focus }}
          className={clsx(
            'col-start-1 row-start-1 aspect-square w-full scale-125 object-cover transition-opacity duration-300 sm:aspect-[8/5] sm:scale-100',
            index !== shown && 'opacity-0',
          )}
        />
      ))}
    </div>
  );
}

/**
 * An app's three points with the picked one's picture beside them, so the picture that changes is in view where it was
 * clicked. On a narrower screen (a phone, a
 * tablet) each point has its own picture under it, and there's nothing to pick.
 */
export function Tour({ shots, eager }: { shots: Shot[]; eager?: boolean }) {
  const [shown, setShown] = useState(0);
  return (
    <>
      <div data-part='tour' className='hidden grid-cols-[17rem_minmax(0,1fr)] items-center gap-8 lg:grid'>
        <div className='grid gap-1'>
          {shots.map((shot, index) => (
            <button
              key={shot.id}
              type='button'
              data-part='point'
              aria-pressed={index === shown}
              onClick={() => setShown(index)}
              className='motion-bg cursor-pointer rounded-lg px-4 py-5 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-muted'
            >
              <span className='block font-medium'>{shot.title}</span>
              <span className='mt-1 block text-sm/relaxed text-muted-foreground'>{shot.text}</span>
            </button>
          ))}
        </div>
        <Pictures shots={shots} shown={shown} eager={eager} />
      </div>
      <div data-part='tour-narrow' className='grid gap-12 lg:hidden'>
        {shots.map((shot) => (
          <div key={shot.id}>
            <h3 className='font-medium'>{shot.title}</h3>
            <p className='mt-1 mb-4 text-sm/relaxed text-muted-foreground'>{shot.text}</p>
            <Pictures shots={[shot]} shown={0} />
          </div>
        ))}
      </div>
    </>
  );
}
