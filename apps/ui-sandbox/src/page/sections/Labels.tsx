// What names or marks something: Count, Tag, FileStatus, Kbd, TextLink.
import { useState } from 'react';
import { FolderOpen, GitBranch, SquareCheck } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { Count } from '@quiver/ui/Count.tsx';
import { IconButton } from '@quiver/ui/IconButton.tsx';
import { StatusBadge, StatusLetter, type FileStatus } from '@quiver/ui/FileStatus.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { TextLink } from '@quiver/ui/TextLink.tsx';
import { Panel, Specimen, StateGrid } from '../Specimen.tsx';

const STATUSES: FileStatus[] = ['added', 'modified', 'deleted', 'renamed', 'excluded'];

export function CountSpecimens() {
  return (
    <Panel>
      <Specimen label='one digit: a circle'>
        <Count>3</Count>
      </Specimen>
      <Specimen label='more: a pill'>
        <Count>128</Count>
      </Specimen>
      <Specimen label="on an icon's corner">
        <span className='relative inline-flex'>
          <IconButton label='Decisions · 3 open'>
            <SquareCheck size={16} />
          </IconButton>
          <Count className='absolute -top-1 -right-1'>3</Count>
        </span>
      </Specimen>
    </Panel>
  );
}

export function TagSpecimens() {
  const [pressed, setPressed] = useState(true);
  const [tonedPressed, setTonedPressed] = useState(true);
  return (
    <Panel>
      <Specimen label='plain'>
        <Tag>component</Tag>
      </Specimen>
      <Specimen label='an icon'>
        <Tag icon={<GitBranch size={11} />}>feature/search</Tag>
      </Specimen>
      <Specimen label='mono, toned'>
        <Tag mono color='var(--question)'>
          src/app.ts:10
        </Tag>
      </Specimen>
      <Specimen label='a dot'>
        <Tag dot='var(--add)'>added</Tag>
      </Specimen>
      <Specimen label='does something: a button'>
        <Tag mono dot='var(--mod)' onClick={() => {}}>
          loadItems
        </Tag>
      </Specimen>
      <Specimen label='pressed'>
        <Tag pressed={pressed} onClick={() => setPressed(!pressed)}>
          all flagged
        </Tag>
      </Specimen>
      <Specimen label='toned, pressed'>
        <Tag color='var(--risk)' pressed={tonedPressed} onClick={() => setTonedPressed(!tonedPressed)}>
          risky
        </Tag>
      </Specimen>
      <Specimen label='long: cut where it sits'>
        <span className='flex w-[140px]'>
          <Tag mono>src/viewer/components/Nav/Tree/FileRow.tsx</Tag>
        </span>
      </Specimen>
    </Panel>
  );
}

// what sprig shows in StatusLetter's place: git's own letter, in the status's color
const GIT_LETTERS: Record<(typeof STATUSES)[number], string> = {
  added: 'U',
  modified: 'T',
  deleted: 'D',
  renamed: 'C',
  excluded: 'X',
};

export function FileStatusSpecimens() {
  return (
    <StateGrid
      columns={STATUSES}
      rows={[
        { label: 'StatusLetter', cells: STATUSES.map((status) => <StatusLetter status={status} />) },
        {
          label: "git's letter (untracked, type changed, copied)",
          cells: STATUSES.map((status) => <StatusLetter status={status} letter={GIT_LETTERS[status]} />),
        },
        { label: 'StatusBadge', cells: STATUSES.map((status) => <StatusBadge status={status} />) },
      ]}
    />
  );
}

export function KbdSpecimens() {
  return (
    <Panel>
      <Specimen label='a combo'>
        <Kbd combo='⌘P' />
      </Specimen>
      <Specimen label='words between keys'>
        <Kbd combo='Ctrl P' />
        <Kbd combo='⌥ click' />
      </Specimen>
      <Specimen label='sm: in a hint'>
        <Kbd combo='⌘ ↵' size='sm' />
      </Specimen>
      <Specimen label='on a primary button'>
        <Button variant='primary' size='sm'>
          Open <Kbd combo='⌘ ↵' />
        </Button>
      </Specimen>
    </Panel>
  );
}

export function TextLinkSpecimens() {
  return (
    <Panel className='flex-col gap-3'>
      <Specimen label='in a sentence'>
        <p className='m-0 text-xs text-muted-foreground'>
          On <b className='text-foreground'>origin</b> → <TextLink>github.com/acme/storefront</TextLink>, fetched with
          plain git.
        </p>
      </Specimen>
      <Specimen label='an icon, and disabled'>
        <p className='m-0 text-xs text-muted-foreground'>
          Saved in{' '}
          <TextLink icon={<FolderOpen size={11} />} className='font-mono'>
            ~/.config/acme/settings.json
          </TextLink>
          , and{' '}
          <TextLink icon={<FolderOpen size={11} />} className='font-mono' disabled>
            acme.json
          </TextLink>{' '}
          while it's being shown.
        </p>
      </Specimen>
      <Specimen label='quiet: underlined under the pointer'>
        <div className='grid gap-1 text-xs'>
          <TextLink quiet icon={null} className='font-semibold'>
            Where do plans live?
          </TextLink>
          <span className='text-muted-foreground'>
            A long answer, cut off…{' '}
            <TextLink quiet icon={null} className='text-xs text-muted-foreground'>
              show all
            </TextLink>
          </span>
        </div>
      </Specimen>
    </Panel>
  );
}
