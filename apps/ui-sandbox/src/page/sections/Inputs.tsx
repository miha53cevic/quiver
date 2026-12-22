// What is typed into or picked from a list: Field, TextArea, Select, ChipSelect.
import { useState } from 'react';
import { FolderPlus, Search } from 'lucide-react';
import { ChipSelect } from '@quiver/ui/ChipSelect.tsx';
import { Checkbox } from '@quiver/ui/Choice.tsx';
import { Kbd } from '@quiver/ui/Kbd.tsx';
import { Field } from '@quiver/ui/Field.tsx';
import { Select } from '@quiver/ui/Select.tsx';
import { TextArea } from '@quiver/ui/TextArea.tsx';
import { Panel, Specimen, StateGrid } from '../Specimen.tsx';

export function FieldSpecimens() {
  const [query, setQuery] = useState('search');
  const [open, setOpen] = useState(true);
  return (
    <StateGrid
      columns={['empty', 'with text', 'disabled']}
      rows={[
        {
          label: 'sm, mono',
          cells: [
            <Field className='w-[220px]' size='sm' mono placeholder='a tag, or a version' aria-label='small' />,
            <Field className='w-[220px]' size='sm' mono defaultValue='v1.2.0' aria-label='small, filled' />,
            <Field
              className='w-[220px]'
              size='sm'
              mono
              disabled
              placeholder='a tag, or a version'
              aria-label='small, disabled'
            />,
          ],
        },
        {
          label: 'md, an icon, clears',
          cells: [
            <Field className='w-[220px]' icon={<Search size={13} />} placeholder='Filter files' aria-label='medium' />,
            <Field
              className='w-[220px]'
              icon={<Search size={13} />}
              placeholder='Filter files'
              aria-label='medium, filled'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery('')}
            />,
            <Field
              className='w-[220px]'
              icon={<Search size={13} />}
              placeholder='Filter files'
              aria-label='medium, disabled'
              disabled
            />,
          ],
        },
        {
          label: 'sm, after the text (end)',
          cells: [
            <Field
              className='w-[220px]'
              size='sm'
              icon={<Search size={13} />}
              placeholder='Filter'
              aria-label='small, a key after it'
              end={<Kbd size='sm' combo='⌘F' />}
            />,
            <Field
              className='w-[260px]'
              size='sm'
              defaultValue='feature/search'
              aria-label='small, an option after it'
              end={
                <Checkbox checked={open} onChange={setOpen} shortcut='⌘⏎' className='text-xs'>
                  open it
                </Checkbox>
              }
            />,
            <Field
              className='w-[220px]'
              size='sm'
              placeholder='Filter'
              aria-label='small, disabled, a key after it'
              disabled
              end={<Kbd size='sm' combo='⌘F' />}
            />,
          ],
        },
        {
          label: 'sm, what’s typed won’t do (invalid)',
          cells: [
            <Field className='w-[220px]' size='sm' invalid placeholder='a branch name' aria-label='small, invalid' />,
            <Field
              className='w-[220px]'
              size='sm'
              invalid
              defaultValue='feature..search'
              aria-label='small, invalid, filled'
            />,
            <Field
              className='w-[220px]'
              size='sm'
              invalid
              disabled
              defaultValue='feature..search'
              aria-label='small, invalid, disabled'
            />,
          ],
        },
        {
          label: 'lg, an icon',
          cells: [
            <Field
              className='w-[220px]'
              size='lg'
              icon={<FolderPlus size={16} />}
              placeholder='Name the project'
              aria-label='large'
            />,
            <Field
              className='w-[220px]'
              size='lg'
              icon={<FolderPlus size={16} />}
              defaultValue='storefront'
              aria-label='large, filled'
            />,
            <Field
              className='w-[220px]'
              size='lg'
              icon={<FolderPlus size={16} />}
              placeholder='Name the project'
              aria-label='large, disabled'
              disabled
            />,
          ],
        },
      ]}
    />
  );
}

export function TextAreaSpecimens() {
  const [draft, setDraft] = useState('');
  const [grown, setGrown] = useState('');
  return (
    <Panel>
      <Specimen label='empty'>
        <TextArea
          className='w-[320px]'
          rows={2}
          aria-label='a question'
          placeholder='Write a note…'
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </Specimen>
      <Specimen label='with text'>
        <TextArea
          className='w-[320px]'
          rows={2}
          aria-label='a note'
          defaultValue='The list loads twice when the page opens. The second load could reuse the first one.'
        />
      </Specimen>
      <Specimen label='disabled'>
        <TextArea className='w-[320px]' rows={2} aria-label='disabled' placeholder='Waiting for a reply…' disabled />
      </Specimen>
      <Specimen label='grow: type, and it grows up to 8 lines'>
        <TextArea
          className='w-[320px]'
          rows={1}
          grow
          aria-label='grows'
          placeholder='A long message…'
          value={grown}
          onChange={(event) => setGrown(event.target.value)}
        />
      </Specimen>
      <Specimen label='mono'>
        <TextArea className='w-[320px]' rows={2} mono aria-label='mono' defaultValue={'const total = items.length;'} />
      </Specimen>
      <Specimen label='bare: in a box that has its own border'>
        <div className='w-[320px] rounded-lg border border-line-strong bg-surface p-3'>
          <TextArea bare rows={2} aria-label='bare' placeholder='Ask your agent…' />
        </div>
      </Specimen>
    </Panel>
  );
}

export function SelectSpecimens() {
  const [branch, setBranch] = useState('main');
  const [base, setBase] = useState('origin/main');
  const [long, setLong] = useState('feature/a-very-long-branch-name-that-does-not-fit-the-chip');
  return (
    <Panel>
      <Specimen label='values'>
        <Select label='branch' value={branch} options={['main', 'develop', 'release/2.0']} onChange={setBranch} />
      </Specimen>
      <Specimen label='values with labels'>
        <Select
          label='base'
          value={base}
          options={[
            { value: 'origin/main', label: 'main on origin' },
            { value: 'HEAD~1', label: 'the commit before' },
          ]}
          onChange={setBase}
        />
      </Specimen>
      <Specimen label='disabled'>
        <Select label='disabled' value='main' options={['main']} onChange={() => {}} disabled />
      </Specimen>
      <Specimen label='sm: beside a small Field or Button'>
        <Select label='branch, small' size='sm' value={branch} options={['main', 'develop']} onChange={setBranch} />
      </Specimen>
      <Specimen label='a long value: cut at 260px'>
        <Select
          label='long'
          value={long}
          options={['feature/a-very-long-branch-name-that-does-not-fit-the-chip', 'main']}
          onChange={setLong}
        />
      </Specimen>
    </Panel>
  );
}

export function ChipSelectSpecimens() {
  const [names, setNames] = useState(['main', 'develop']);
  const [empty, setEmpty] = useState<string[]>([]);
  const [kept, setKept] = useState(['release/2.0']);
  const suggestions = ['main', 'develop', 'staging', 'release/2.0', 'release/2.1'];
  return (
    <Panel className='[&>figure]:w-[320px]'>
      <Specimen label='empty, a placeholder'>
        <ChipSelect label='empty' values={empty} onChange={setEmpty} options={suggestions} placeholder='Add a branch' />
      </Specimen>
      <Specimen label='with chips; type for suggestions, ⌫ removes the last'>
        <ChipSelect label='with chips' values={names} onChange={setNames} options={suggestions} />
      </Specimen>
      <Specimen label='a fixed first name, with its note'>
        <ChipSelect
          label='with a fixed name'
          values={kept}
          onChange={setKept}
          options={suggestions}
          fixed={{ name: 'main', note: 'default' }}
        />
      </Specimen>
    </Panel>
  );
}
