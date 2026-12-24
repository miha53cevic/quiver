// @quiver/ui's motion core (motion.ts), each helper on demand. Nothing here moves while less motion is asked for, or
// before the page has settled (motionReady): what the page arrives with never moves.
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Folder, Plus } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { Disclosure } from '@quiver/ui/Disclosure.tsx';
import { ProgressRing } from '@quiver/ui/ProgressRing.tsx';
import { Roll } from '@quiver/ui/Roll.tsx';
import { Ticker } from '@quiver/ui/Ticker.tsx';
import { Tab } from '@quiver/ui/Tab.tsx';
import {
  crossFade,
  fadeIn,
  flip,
  growClosed,
  growOpen,
  narrowOut,
  places,
  pop,
  riseIn,
  riseInEach,
  slideIn,
  slideOut,
  widenIn,
} from '@quiver/ui/motion.ts';
import { Panel, Specimen } from '../Specimen.tsx';

const CARD = 'rounded-md border border-border bg-popover px-3 py-2 text-xs';

function RiseIn() {
  const [items, setItems] = useState<number[]>([]);
  return (
    <Specimen label='riseIn: what just mounted'>
      <div className='grid w-[200px] gap-2'>
        <Button size='xs' className='justify-self-start' onClick={() => setItems([...items, items.length + 1])}>
          <Plus size={12} /> Add a message
        </Button>
        {items.slice(-3).map((item) => (
          <div key={item} ref={riseIn} className={CARD}>
            Message {item}
          </div>
        ))}
      </div>
    </Specimen>
  );
}

function RiseInEach() {
  const [round, setRound] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  return (
    <Specimen label="riseInEach: a flow's cards, one after another">
      <div className='grid w-[200px] gap-2'>
        <Button
          size='xs'
          className='justify-self-start'
          onClick={() => {
            setRound(round + 1);
            requestAnimationFrame(() => list.current && riseInEach(list.current.children));
          }}
        >
          Play
        </Button>
        <div ref={list} key={round} className='grid gap-2'>
          {['Pick a folder', 'Name the project', 'Open it'].map((step) => (
            <div key={step} className={CARD}>
              {step}
            </div>
          ))}
        </div>
      </div>
    </Specimen>
  );
}

function FadeIn() {
  const [round, setRound] = useState(0);
  return (
    <Specimen label='fadeIn: an answer where it stands'>
      <div className='grid w-[200px] gap-2'>
        <Button size='xs' className='justify-self-start' onClick={() => setRound(round + 1)}>
          Answer again
        </Button>
        <div key={round} ref={round ? (element) => void fadeIn(element) : undefined} className={CARD}>
          Answer {round + 1}
        </div>
      </div>
    </Specimen>
  );
}

function GrowOpen() {
  const [open, setOpen] = useState(false);
  const grown = useRef<HTMLDivElement | null>(null);
  // stable, so a render after it opened doesn't grow it again
  const opened = useCallback((element: HTMLDivElement | null) => {
    grown.current = element;
    growOpen(element);
  }, []);
  return (
    <Specimen label='growOpen / growClosed: a folder’s files'>
      <div className='grid w-[200px] gap-1 text-xs [&>button]:px-2 [&>button]:py-1'>
        <Disclosure
          open={open}
          onClick={() => {
            if (!open) return setOpen(true);
            growClosed(grown.current, () => setOpen(false), grown.current?.children ?? []);
          }}
        >
          src/
        </Disclosure>
        {open && (
          <div ref={opened} className='grid overflow-hidden pl-6'>
            {['app.ts', 'store.ts', 'types.ts'].map((name) => (
              <div key={name} className='py-1 font-mono text-muted-foreground'>
                {name}
              </div>
            ))}
          </div>
        )}
      </div>
    </Specimen>
  );
}

function SlideIn() {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement | null>(null);
  // stable, so a render after it opened doesn't slide it in again
  const shown = useCallback((element: HTMLDivElement | null) => {
    panel.current = element;
    slideIn(element, 'right');
  }, []);
  return (
    <Specimen label='slideIn / slideOut: a panel from its edge'>
      <div className='grid w-[280px] gap-2'>
        <Button
          size='xs'
          className='justify-self-start'
          onClick={() => (open ? slideOut(panel.current, 'right', () => setOpen(false)) : setOpen(true))}
        >
          {open ? 'Close the panel' : 'Open the panel'}
        </Button>
        <div className='flex h-[88px] overflow-hidden rounded-md border border-border'>
          <div className='flex-1 p-2 text-xs text-muted-foreground'>The page</div>
          {open && (
            <div ref={shown} className='w-[120px] border-l border-border bg-popover p-2 text-xs'>
              Ask
            </div>
          )}
        </div>
      </div>
    </Specimen>
  );
}

function WidenIn() {
  const [tabs, setTabs] = useState(['storefront']);
  const [next, setNext] = useState(1);
  return (
    <Specimen label='widenIn / narrowOut: a tab opens and closes'>
      <div className='grid w-[360px] gap-2'>
        <Button
          size='xs'
          className='justify-self-start'
          onClick={() => {
            setTabs([...tabs, 'project ' + next]);
            setNext(next + 1);
          }}
        >
          <Plus size={12} /> Open a tab
        </Button>
        <div className='flex gap-1' role='tablist'>
          {tabs.map((name) => (
            <Tab
              key={name}
              tabRef={name === 'storefront' ? undefined : widenIn}
              active={name === tabs.at(-1)}
              floatButtons
              onClose={() => {
                const tab = document.querySelector(`[data-motion-tab="${name}"]`);
                narrowOut(tab, () => setTabs((names) => names.filter((each) => each !== name)));
              }}
              closeLabel={'Close ' + name}
              data-motion-tab={name}
            >
              <Folder size={13} />
              {name}
            </Tab>
          ))}
        </div>
      </div>
    </Specimen>
  );
}

function Flip() {
  const [items, setItems] = useState(['app.ts', 'store.ts', 'types.ts', 'db.ts']);
  const list = useRef<HTMLDivElement>(null);
  const ghosts = useRef<HTMLDivElement>(null);
  const change = (next: string[]) => {
    const rows = () => list.current?.querySelectorAll<HTMLElement>('[data-key]') ?? [];
    const before = places(rows(), (row) => row.dataset.key);
    setItems(next);
    requestAnimationFrame(() => flip(rows(), (row) => row.dataset.key, before, ghosts.current));
  };
  return (
    <Specimen label='flip: a list closes its gaps'>
      <div className='grid w-[200px] gap-2'>
        <div className='flex gap-2'>
          <Button size='xs' className='justify-self-start' onClick={() => change([...items].reverse())}>
            Reverse
          </Button>
          <Button size='xs' disabled={items.length < 2} onClick={() => change(items.slice(1))}>
            Drop the first
          </Button>
        </div>
        <div className='relative'>
          <div ref={list} className='grid gap-1'>
            {items.map((item) => (
              <div key={item} data-key={item} className={CARD}>
                {item}
              </div>
            ))}
          </div>
          <div ref={ghosts} className='pointer-events-none absolute inset-0' />
        </div>
      </div>
    </Specimen>
  );
}

function Pop() {
  const ring = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(7);
  return (
    <Specimen label='pop: something just done'>
      <div className='flex items-center gap-3'>
        <span ref={ring} className='inline-flex'>
          <ProgressRing done={done} total={8} label='files viewed' />
        </span>
        <Button
          size='xs'
          className='justify-self-start'
          onClick={() => {
            setDone(done === 8 ? 7 : 8);
            if (done === 7) pop(ring.current);
          }}
        >
          {done === 8 ? 'Undo' : 'View the last file'}
        </Button>
      </div>
    </Specimen>
  );
}

function CrossFade() {
  const [notes, setNotes] = useState(false);
  return (
    <Specimen label='crossFade: the page changes in place'>
      <div className='grid w-[200px] gap-2'>
        <Button
          size='xs'
          className='justify-self-start'
          onClick={() => crossFade(() => flushSync(() => setNotes(!notes)))}
        >
          Switch
        </Button>
        <div className={CARD}>{notes ? 'The notes' : 'The code'}</div>
      </div>
    </Specimen>
  );
}

export function MotionSpecimens() {
  return (
    <Panel>
      <RiseIn />
      <RiseInEach />
      <FadeIn />
      <GrowOpen />
      <SlideIn />
      <WidenIn />
      <Flip />
      <Pop />
      <CrossFade />
    </Panel>
  );
}

/** Roll: a count that rolls up as it grows, down as it shrinks. Ticker: only the characters that changed roll. */
export function RollSpecimens() {
  const [count, setCount] = useState(3);
  const [seconds, setSeconds] = useState(8);
  const [running, setRunning] = useState(false);
  // a clock for the ticker while it runs: nothing else in the sandbox keeps time
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <Panel>
      <Specimen label='Roll: up when it grows, down when it shrinks'>
        <div className='flex items-center gap-3 text-base'>
          <Button size='sm' onClick={() => setCount(Math.max(0, count - 1))}>
            Fewer
          </Button>
          <span data-part='roll-sample'>
            <Roll value={count} />
          </span>
          <Button size='sm' onClick={() => setCount(count + 1)}>
            More
          </Button>
        </div>
      </Specimen>
      <Specimen label='Ticker: 9s → 10s keeps the s, rolls the rest'>
        <div className='flex items-center gap-3 text-xs'>
          <span data-part='ticker-sample' className='text-foreground'>
            <Ticker text={seconds + 's'} />
          </span>
          <Button size='sm' onClick={() => setRunning(!running)}>
            {running ? 'Stop' : 'Start'}
          </Button>
          <Button size='sm' onClick={() => setSeconds(seconds + 1)}>
            One second
          </Button>
        </div>
      </Specimen>
    </Panel>
  );
}
