// The controls that pick or set a value in place: Segmented, Stepper, Switch, Chip, Choice.
import { useState } from 'react';
import { Code, FileText } from 'lucide-react';
import { Chip } from '@quiver/ui/Chip.tsx';
import { Checkbox, Choice, ChoiceList } from '@quiver/ui/Choice.tsx';
import { Segmented } from '@quiver/ui/Segmented.tsx';
import { Stepper } from '@quiver/ui/Stepper.tsx';
import { Switch } from '@quiver/ui/Switch.tsx';
import { UI_ZOOMS } from '@quiver/ui/zoom.ts';
import { Panel, Specimen } from '../Specimen.tsx';

export function SegmentedSpecimens() {
  const [level, setLevel] = useState(1);
  const [view, setView] = useState('code');
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('files');
  const [icons, setIcons] = useState('code');
  return (
    <Panel>
      <Specimen label='sm (the default)'>
        <Segmented
          label='density'
          options={[0, 1, 2, 3].map((value) => ({ value, label: String(value) }))}
          value={level}
          onChange={setLevel}
        />
      </Specimen>
      <Specimen label='lg, with a badge'>
        <Segmented
          label='view'
          size='lg'
          options={[
            { value: 'code', label: 'Code' },
            { value: 'notes', label: 'Notes', badge: <span className='dot' /> },
          ]}
          value={view}
          onChange={setView}
        />
      </Specimen>
      <Specimen label='md, fill: clicked again, nothing is picked'>
        <div className='w-[260px]'>
          <Segmented
            label='filter'
            fill
            size='md'
            options={['all', 'open', 'done'].map((value) => ({ value, label: value }))}
            value={filter}
            onChange={(value) => setFilter(filter === value ? '' : value)}
          />
        </div>
      </Specimen>
      <Specimen label='tabs'>
        <Segmented
          label='panel'
          tabs
          options={['files', 'commits'].map((value) => ({ value, label: value }))}
          value={tab}
          onChange={setTab}
        />
      </Specimen>
      <Specimen label='icons, with tips and keys'>
        <Segmented
          label='shown as'
          options={[
            { value: 'code', label: '', ariaLabel: 'Code', icon: <Code size={14} />, tip: 'Code', shortcut: 'c' },
            { value: 'text', label: '', ariaLabel: 'Text', icon: <FileText size={14} />, tip: 'Text', shortcut: 't' },
          ]}
          value={icons}
          onChange={setIcons}
        />
      </Specimen>
      <Specimen label='icons: square, as narrow as an IconButton'>
        <Segmented
          label='shown as'
          icons
          options={[
            { value: 'code', label: <Code size={14} />, ariaLabel: 'Code', tip: 'Code' },
            { value: 'text', label: <FileText size={14} />, ariaLabel: 'Text', tip: 'Text' },
          ]}
          value={icons}
          onChange={setIcons}
        />
      </Specimen>
    </Panel>
  );
}

export function StepperSpecimens() {
  const [size, setSize] = useState(12);
  const [zoom, setZoom] = useState(110);
  return (
    <Panel>
      <Specimen label='between its ends'>
        <Stepper
          label='code size'
          value={size + 'px'}
          lessLabel='Smaller'
          moreLabel='Larger'
          atMin={size === 10}
          atMax={size === 14}
          onStep={(delta) => setSize(size + delta)}
        />
      </Specimen>
      <Specimen label='at its start'>
        <Stepper label='at its start' value='10px' lessLabel='Smaller' moreLabel='Larger' atMin onStep={() => {}} />
      </Specimen>
      <Specimen label='at its end'>
        <Stepper label='at its end' value='24px' lessLabel='Smaller' moreLabel='Larger' atMax onStep={() => {}} />
      </Specimen>
      <Specimen label='home: a click on the value goes back to the default'>
        <Stepper
          label='UI size'
          value={zoom + '%'}
          lessLabel='Smaller'
          moreLabel='Bigger'
          atMin={zoom === UI_ZOOMS[0]}
          atMax={zoom === UI_ZOOMS[UI_ZOOMS.length - 1]}
          onStep={(delta) => setZoom(UI_ZOOMS[UI_ZOOMS.indexOf(zoom) + delta] ?? zoom)}
          home={{ label: 'Back to 100%', onClick: () => setZoom(100) }}
        />
      </Specimen>
    </Panel>
  );
}

export function SwitchSpecimens() {
  const [on, setOn] = useState(true);
  const [named, setNamed] = useState(false);
  return (
    <Panel>
      <Specimen label='on'>
        <Switch label='wrap lines' checked={on} onChange={setOn} />
      </Specimen>
      <Specimen label='off'>
        <Switch label='off' checked={false} onChange={() => {}} />
      </Specimen>
      <Specimen label='disabled, on'>
        <Switch label='decided by another setting' checked disabled onChange={() => {}} />
      </Specimen>
      <Specimen label='disabled, off'>
        <Switch label='decided by another setting' checked={false} disabled onChange={() => {}} />
      </Specimen>
      <Specimen label='with words of its own'>
        <Switch checked={named} onChange={setNamed}>
          <span className='text-xs'>Use gh</span>
        </Switch>
      </Specimen>
    </Panel>
  );
}

export function ChipSpecimens() {
  const [chips, setChips] = useState({ logging: true, imports: false, word: true, plain: false });
  return (
    <Panel>
      <Specimen label='a color, on'>
        <Chip color='var(--add)' checked={chips.logging} onChange={(logging) => setChips({ ...chips, logging })}>
          logging
        </Chip>
      </Specimen>
      <Specimen label='a color, off'>
        <Chip color='var(--ren)' checked={chips.imports} onChange={(imports) => setChips({ ...chips, imports })}>
          imports
        </Chip>
      </Specimen>
      <Specimen label='no color, on'>
        <Chip checked={chips.word} onChange={(word) => setChips({ ...chips, word })}>
          word
        </Chip>
      </Specimen>
      <Specimen label='no color, off'>
        <Chip checked={chips.plain} onChange={(plain) => setChips({ ...chips, plain })}>
          whitespace
        </Chip>
      </Specimen>
    </Panel>
  );
}

export function ChoiceSpecimens() {
  const [range, setRange] = useState('staged');
  const [ticks, setTicks] = useState({ cache: true, history: false });
  const [toggled, setToggled] = useState<string | null>('weekly');
  const [inline, setInline] = useState({ origin: true, tags: false, open: true });
  return (
    <Panel className='[&>figure]:w-[320px]'>
      <Specimen label='radios: picked, rest, disabled' className='w-full'>
        <ChoiceList type='radio' label='Changes'>
          {['worktree', 'staged'].map((value) => (
            <Choice
              key={value}
              type='radio'
              name='sandbox-range'
              checked={range === value}
              onChange={() => setRange(value)}
              label={value === 'worktree' ? 'Working tree' : 'Staged'}
              hint={value === 'worktree' ? "Changes you haven't staged" : 'What the next commit would take'}
              meta={value === 'worktree' ? '3 files' : '1 file'}
            />
          ))}
          <Choice type='radio' name='sandbox-range' checked={false} disabled onChange={() => {}} label='Disabled' />
        </ChoiceList>
      </Specimen>
      <Specimen label='checkboxes: ticked, rest' className='w-full'>
        <ChoiceList type='checkbox' label='What to clear'>
          <Choice
            type='checkbox'
            checked={ticks.cache}
            onChange={(cache) => setTicks({ ...ticks, cache })}
            label='Cache'
            hint='3 projects'
          />
          <Choice
            type='checkbox'
            checked={ticks.history}
            onChange={(history) => setTicks({ ...ticks, history })}
            label='Recent searches'
            hint='12 searches · on this machine'
          />
        </ChoiceList>
      </Specimen>
      <Specimen label='toggle: a picked radio clicked again unpicks' className='w-full'>
        <ChoiceList type='radio' label='How often'>
          {['daily', 'weekly'].map((value) => (
            <Choice
              key={value}
              type='radio'
              name='sandbox-often'
              toggle
              checked={toggled === value}
              onChange={(checked) => setToggled(checked ? value : null)}
              label={value}
            />
          ))}
        </ChoiceList>
      </Specimen>
      <Specimen label='Checkbox: a tick inline — ticked, rest, disabled, with a key' className='w-full'>
        <div className='flex flex-wrap gap-4'>
          <Checkbox checked={inline.origin} onChange={(origin) => setInline({ ...inline, origin })}>
            Also on origin
          </Checkbox>
          <Checkbox checked={inline.tags} onChange={(tags) => setInline({ ...inline, tags })}>
            Its tags
          </Checkbox>
          <Checkbox checked disabled onChange={() => {}}>
            Required
          </Checkbox>
          <Checkbox checked={inline.open} onChange={(open) => setInline({ ...inline, open })} shortcut='⌘⏎'>
            Open it
          </Checkbox>
        </div>
      </Specimen>
    </Panel>
  );
}
