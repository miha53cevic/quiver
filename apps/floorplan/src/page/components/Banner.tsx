// Across the top of the pane, when something is wrong with the server: the planner stopped, or a change
// wasn't saved. Nothing when all is well; the agent's state is the tab on the dock's card.
import { CircleAlert, Unplug } from 'lucide-react';
import { Banner as Strip } from '@quiver/ui/Banner.tsx';
import { usePlanner } from '../store.ts';

export function Banner() {
  const error = usePlanner((state) => state.error);
  const gone = usePlanner((state) => state.gone);
  if (!gone && !error) return null;
  return (
    <Strip
      data-kind={gone ? 'gone' : 'failed'}
      className='absolute inset-x-0 top-0 z-(--z-sticky) shadow-2'
      icon={gone ? <Unplug size={14} /> : <CircleAlert size={14} />}
      title={gone ? 'The planner stopped' : 'Not saved'}
    >
      {gone ? 'Run floorplan open to start it again.' : error}
    </Strip>
  );
}
