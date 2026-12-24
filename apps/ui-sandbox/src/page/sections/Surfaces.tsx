// What holds other things: Card, and Message (what the reader sent the agent).
import { Cpu, Mic } from 'lucide-react';
import { Button } from '@quiver/ui/Button.tsx';
import { Card, CardBody, CardHeader } from '@quiver/ui/Card.tsx';
import { listRow } from '@quiver/ui/ListRow.tsx';
import { Message } from '@quiver/ui/Message.tsx';
import { Tag } from '@quiver/ui/Tag.tsx';
import { Panel, Specimen } from '../Specimen.tsx';

export function CardSpecimens() {
  return (
    <Panel>
      <Specimen label='md (the default): a header and a body'>
        <Card className='w-[280px]'>
          <CardHeader title='Voice' description='Speak a message instead of typing it' />
          <CardBody>Downloads a model once, about 140 MB.</CardBody>
        </Card>
      </Specimen>
      <Specimen label='sm, with an action'>
        <Card size='sm' className='w-[280px]'>
          <CardHeader
            title='Whisper'
            description='Runs on this machine'
            action={
              <Button size='xs'>
                <Mic size={13} /> Set up
              </Button>
            }
          />
        </Card>
      </Specimen>
      <Specimen label='flush: rows of its own'>
        <Card size='sm' flush className='w-[280px] p-1'>
          {['a1b2c3d fix the range', '9f8e7d6 add parseRange', '4c5d6e7 tests'].map((row, index) => (
            <button key={row} {...listRow(index === 0, 'px-2 py-1 text-sm')}>
              <span className='mr-2 font-mono text-xs text-muted-foreground'>{row.slice(0, 7)}</span>
              {row.slice(8)}
            </button>
          ))}
        </Card>
      </Specimen>
      <Specimen label='flush: a strip over its content'>
        <Card flush className='w-[280px]'>
          <div className='flex h-8 items-center gap-2 border-b border-border px-3 text-xs text-muted-foreground'>
            <Cpu size={13} /> Algorithm
          </div>
          <div className='p-3 text-sm'>1. Read the staged diff</div>
        </Card>
      </Specimen>
    </Panel>
  );
}

export function MessageSpecimens() {
  return (
    <Panel className='flex-col items-stretch'>
      <Specimen label='sent' wide>
        <div className='flex w-full flex-col'>
          <Message>Make the dock narrower.</Message>
        </div>
      </Specimen>
      <Specimen label='with what it is about' wide>
        <div className='flex w-full flex-col'>
          <Message>
            <div className='flex gap-1'>
              <Tag mono>parseRange</Tag>
            </div>
            Why does this skip the last line?
          </Message>
        </div>
      </Specimen>
      <Specimen label='queued: goes after the reply' wide>
        <div className='flex w-full flex-col'>
          <Message queued>And the drawer too.</Message>
        </div>
      </Specimen>
      <Specimen label='stale: the code changed since' wide>
        <div className='flex w-full flex-col'>
          <Message stale>What does this return on an empty file?</Message>
        </div>
      </Specimen>
    </Panel>
  );
}
