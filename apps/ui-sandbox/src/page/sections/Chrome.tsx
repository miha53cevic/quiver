// The app's frame: TopBar, Brand, Swatch; and what a page shows when it breaks (ErrorBoundary, CrashPanel).
import { useState } from 'react';
import { Button } from '@quiver/ui/Button.tsx';
import { Brand } from '@quiver/ui/Brand.tsx';
import { CrashPanel, ErrorBoundary } from '@quiver/ui/ErrorBoundary.tsx';
import { Swatch } from '@quiver/ui/Swatch.tsx';
import { TopBar, TopBarDivider } from '@quiver/ui/TopBar.tsx';
import { themeNamed } from '@quiver/theme';
import { Panel, Specimen } from '../Specimen.tsx';

export function TopBarSpecimens() {
  const light = themeNamed('github-light');
  return (
    <Panel className='flex-col'>
      <Specimen wide label='TopBar: Brand, a divider, swatches (the page theme, then given colors)'>
        <div className='w-full max-w-[880px] overflow-hidden rounded-xl border border-border'>
          <TopBar>
            <Brand name='floorplan' />
            <TopBarDivider />
            <Swatch />
            <Swatch bg={light.bg} accent={light.accent} />
          </TopBar>
        </div>
      </Specimen>
      <Specimen label='Brand as a heading, for each app'>
        <div className='flex gap-6'>
          {['lens', 'floorplan', 'sprig'].map((name) => (
            <Brand key={name} name={name} as='h1' />
          ))}
        </div>
      </Specimen>
    </Panel>
  );
}

/** Throws while it renders: what the boundary is there for */
function Broken(): never {
  throw new TypeError("Cannot read properties of undefined (reading 'items')");
}

export function ErrorBoundarySpecimens() {
  const [broken, setBroken] = useState(false);
  const [round, setRound] = useState(0);
  return (
    <Panel className='flex-col'>
      <Specimen wide label='CrashPanel: what a crash shows'>
        <div className='w-full max-w-[880px] rounded-xl border border-border'>
          <CrashPanel
            app='sprig'
            what='this screen'
            error={new TypeError("Cannot read properties of undefined (reading 'items')")}
          />
        </div>
      </Specimen>
      <Specimen wide label='ErrorBoundary: throw in a child, and it takes the child’s place'>
        <div className='grid w-full max-w-[880px] gap-2'>
          <div className='flex gap-2'>
            <Button size='sm' variant='danger' disabled={broken} onClick={() => setBroken(true)}>
              Throw
            </Button>
            <Button
              size='sm'
              disabled={!broken}
              onClick={() => {
                setBroken(false);
                setRound(round + 1);
              }}
            >
              Put it back
            </Button>
          </div>
          <div data-part='boundary-sample' className='rounded-xl border border-border'>
            <ErrorBoundary key={round} app='ui-sandbox' what='this specimen'>
              {broken ? (
                <Broken />
              ) : (
                <p className='m-0 p-4 text-xs text-muted-foreground'>A child that renders fine.</p>
              )}
            </ErrorBoundary>
          </div>
        </div>
      </Specimen>
    </Panel>
  );
}
