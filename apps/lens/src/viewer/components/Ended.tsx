import { Brand } from '@quiver/ui/Brand.tsx';

/** What's left after End session: the server is gone, so the page says what was kept and how to come back. */
export function Ended() {
  return (
    <main data-part='ended' className='grid h-(--screen-h) place-items-center bg-background p-6'>
      <div className='flex max-w-[28rem] flex-col items-center gap-3 text-center'>
        <Brand name='lens' className='mr-0 text-2xl' />
        <h1 className='m-0 font-serif text-xl font-bold text-foreground'>Session ended</h1>
        <p className='m-0 text-sm/[1.6] text-muted-foreground'>
          You ended this review and the lens server stopped. Your viewed marks and notes are saved: run{' '}
          <span className='font-mono text-foreground'>lens</span> here again to pick up where you left off.
        </p>
        <p className='m-0 text-xs text-faint'>You can close this tab.</p>
      </div>
    </main>
  );
}
