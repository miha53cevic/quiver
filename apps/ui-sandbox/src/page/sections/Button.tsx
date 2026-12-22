import { useState } from 'react';
import { MessageSquare, RefreshCw, X } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { Panel, Specimen, StateGrid } from '../Specimen.tsx';

const VARIANTS = ['default', 'ghost', 'primary', 'danger'] as const;
const STATES = ['md', 'sm', 'xs', 'with an icon', 'pressed', 'busy', 'disabled'];

export function ButtonSpecimens() {
  const [pressed, setPressed] = useState(true);
  return (
    <>
      <StateGrid
        columns={STATES}
        rows={VARIANTS.map((variant) => ({
          label: variant,
          cells: [
            <Button variant={variant}>Refresh</Button>,
            <Button variant={variant} size='sm'>
              Refresh
            </Button>,
            <Button variant={variant} size='xs'>
              Refresh
            </Button>,
            <Button variant={variant} size='sm'>
              <RefreshCw size={12} /> Refresh
            </Button>,
            <Button variant={variant} size='sm' aria-pressed={pressed} onClick={() => setPressed(!pressed)}>
              Pressed
            </Button>,
            <Button variant={variant} size='sm' busy>
              <RefreshCw size={12} /> Refreshing
            </Button>,
            <Button variant={variant} size='sm' disabled>
              Refresh
            </Button>,
          ],
        }))}
      />
      <Panel className='mt-3'>
        <Specimen label='with a key: its tooltip teaches it, lined up with its end'>
          <Button shortcut='r' tip='Refresh'>
            With a key
          </Button>
        </Specimen>
        <Specimen label='tooltip lined up with its start'>
          <Button shortcut='r' tip='Refresh' tipSide='start'>
            On the left
          </Button>
        </Specimen>
        <Specimen label='a long label'>
          <Button>Open the repository in a new window</Button>
        </Specimen>
      </Panel>
    </>
  );
}

export function IconButtonSpecimens() {
  const [pressed, setPressed] = useState(true);
  return (
    <StateGrid
      columns={['rest', 'with a key', 'pressed', 'busy', 'disabled', 'says itself (no tip)']}
      rows={(['md', 'sm', 'xs'] as const).map((size) => {
        const icon = { md: 15, sm: 14, xs: 12 }[size];
        return {
          label: size,
          cells: [
            <IconButton label='Refresh' size={size}>
              <RefreshCw size={icon} />
            </IconButton>,
            <IconButton label='Refresh' shortcut='r' size={size}>
              <RefreshCw size={icon} />
            </IconButton>,
            <IconButton label='Ask' size={size} aria-pressed={pressed} onClick={() => setPressed(!pressed)}>
              <MessageSquare size={icon} />
            </IconButton>,
            <IconButton label='Refreshing' size={size} busy>
              <RefreshCw size={icon} />
            </IconButton>,
            <IconButton label='Refresh' size={size} disabled>
              <RefreshCw size={icon} />
            </IconButton>,
            <IconButton label='Close' size={size} tip={false}>
              <X size={icon} />
            </IconButton>,
          ],
        };
      })}
    />
  );
}
