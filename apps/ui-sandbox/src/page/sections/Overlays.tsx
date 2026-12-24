// What shows over the page: HoverCard, the page's tooltips (Tip), Modal.
import { useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { Choice, ChoiceList } from '@quiver/ui/Choice.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { HoverCard, type HoverAnchor } from '@quiver/ui/HoverCard.tsx';
import { Modal } from '@quiver/ui/Modal.tsx';
import { tipAttrs } from '@quiver/ui/Tip.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

export function HoverCardSpecimens() {
  const [anchor, setAnchor] = useState<HoverAnchor | null>(null);
  return (
    <Panel>
      <Specimen label='a name to hover: its card says what it is'>
        <code
          data-part='hover-target'
          className='rounded-xs font-mono text-code text-primary hover:bg-accent'
          onPointerEnter={(event) => setAnchor(event.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setAnchor(null)}
        >
          findTsc
        </code>
        {anchor && (
          <HoverCard anchor={anchor}>
            <pre className='font-mono text-code whitespace-pre-wrap'>function findTsc(root: string): string | null</pre>
            <p>The project&apos;s own version, else the one that came with the app.</p>
          </HoverCard>
        )}
      </Specimen>
    </Panel>
  );
}

export function TooltipSpecimens() {
  return (
    <Panel>
      <Specimen label='says more than the text does'>
        <span className='text-xs text-muted-foreground' {...tipAttrs('Says more than the text does')}>
          Hover me
        </span>
      </Specimen>
      <Specimen label='with a key'>
        <span className='text-xs text-muted-foreground' {...tipAttrs('Refresh', { shortcut: 'r' })}>
          Hover me
        </span>
      </Specimen>
      <Specimen label='lined up with its end'>
        <span className='text-xs text-muted-foreground' {...tipAttrs('For a control on the right', { side: 'end' })}>
          Hover me
        </span>
      </Specimen>
      <Specimen label='cut off: shows the whole'>
        <span
          className='max-w-[160px] overflow-hidden font-mono text-xs text-ellipsis whitespace-nowrap text-muted-foreground'
          {...tipAttrs('src/viewer/components/Nav/Tree/FileRow.tsx', { cut: true })}
        >
          src/viewer/components/Nav/Tree/FileRow.tsx
        </span>
      </Specimen>
      <Specimen label='not cut off: none'>
        <span className='font-mono text-xs text-muted-foreground' {...tipAttrs('src/short.ts', { cut: true })}>
          src/short.ts
        </span>
      </Specimen>
    </Panel>
  );
}

export function ModalSpecimens() {
  const [open, setOpen] = useState<'sm' | 'md' | 'lg' | null>(null);
  const [filter, setFilter] = useState('');
  const [name, setName] = useState('');
  const [what, setWhat] = useState({ open: true, git: false });
  const close = () => setOpen(null);
  return (
    <Panel>
      <Specimen label='sm: a form; Esc or the dim closes it'>
        <Button onClick={() => setOpen('sm')}>Open a small dialog</Button>
      </Specimen>
      <Specimen label='md: a long body that scrolls, lines at its edges'>
        <Button onClick={() => setOpen('md')}>Open a long dialog</Button>
      </Specimen>
      <Specimen label='lg: a ✕, a bar the body scrolls under, no footer'>
        <Button onClick={() => setOpen('lg')}>Open a large dialog</Button>
      </Specimen>
      <Modal
        open={open === 'lg'}
        onClose={close}
        part='sandbox-modal-lg'
        width='lg'
        title='Keyboard shortcuts'
        closeButton
        bar={
          <div className='pt-2'>
            <Field
              data-autofocus
              icon={<Search size={14} />}
              placeholder='Filter by a word'
              aria-label='Filter'
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              onClear={() => setFilter('')}
            />
          </div>
        }
      >
        {Array.from({ length: 30 }, (_, index) => 'Shortcut ' + (index + 1))
          .filter((line) => line.toLowerCase().includes(filter.trim().toLowerCase()))
          .map((line) => (
            <p key={line} className='m-0 text-xs'>
              {line}
            </p>
          ))}
      </Modal>
      <Modal
        open={open === 'sm'}
        onClose={close}
        part='sandbox-modal-sm'
        title='Name the project'
        description='It goes in your projects folder.'
        footer={
          <>
            <Button variant='ghost' onClick={close}>
              Cancel
            </Button>
            <Button variant='primary' disabled={!name} onClick={close}>
              Create
            </Button>
          </>
        }
      >
        <Field
          data-autofocus
          placeholder='storefront'
          aria-label='name'
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <ChoiceList type='checkbox' label='Then'>
          <Choice
            type='checkbox'
            checked={what.open}
            onChange={(open) => setWhat({ ...what, open })}
            label='Open it in a new tab'
          />
          <Choice
            type='checkbox'
            checked={what.git}
            onChange={(git) => setWhat({ ...what, git })}
            label='Start a git repository in it'
          />
        </ChoiceList>
      </Modal>
      <Modal
        open={open === 'md'}
        onClose={close}
        part='sandbox-modal-md'
        width='md'
        title="What's new in 0.9"
        footer={
          <>
            <span className='flex-1 text-xs text-muted-foreground'>Scroll: the lines show while text is hidden.</span>
            <Button variant='primary' onClick={close}>
              Done
            </Button>
          </>
        }
      >
        {Array.from({ length: 24 }, (_, index) => (
          <p key={index} className='m-0 text-xs'>
            {index + 1}. A change worth a line: the list keeps its place when the page reloads.
          </p>
        ))}
      </Modal>
    </Panel>
  );
}
