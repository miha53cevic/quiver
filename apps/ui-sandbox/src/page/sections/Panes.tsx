// What a page's panes and pictures use: Resizer (a panel's edge, upright or across), Lightbox (an image on its own).
import { useMemo, useState } from 'react';
import { Lightbox } from '@quiver/ui/Lightbox.tsx';
import { Resizer } from '@quiver/ui/Resizer.tsx';
import { themeNamed } from '@quiver/theme';
import { Panel, Specimen } from '../Specimen.tsx';

const LIMITS = { min: 120, max: 320 };
const HEIGHTS = { min: 60, max: 200 };

export function ResizerSpecimens() {
  const [left, setLeft] = useState(180);
  const [right, setRight] = useState(200);
  const [bottom, setBottom] = useState(100);
  return (
    <Panel>
      <Specimen
        wide
        label='a panel before the handle and one after it: drag, ← → (20px), Home and End (the limits), double-click (back to the first width)'
      >
        <div
          data-part='resizer-sample'
          className='flex h-[160px] w-full max-w-[880px] overflow-hidden rounded-xl border border-border text-xs text-muted-foreground'
        >
          <div id='sandbox-panel-before' className='flex-none bg-card p-3' style={{ width: left }}>
            {left}px
          </div>
          <Resizer
            id='sandbox-resizer-before'
            label='Resize the left panel'
            panelId='sandbox-panel-before'
            panel='before'
            width={left}
            limits={LIMITS}
            initial={180}
            widthAt={(event, panel) =>
              Math.min(LIMITS.max, Math.max(LIMITS.min, event.clientX - panel.getBoundingClientRect().left))
            }
            onResize={setLeft}
          />
          <div className='min-w-0 flex-1 p-3'>the rest</div>
          <Resizer
            id='sandbox-resizer-after'
            label='Resize the right panel'
            panelId='sandbox-panel-after'
            panel='after'
            width={right}
            limits={LIMITS}
            initial={200}
            widthAt={(event, panel) =>
              Math.min(LIMITS.max, Math.max(LIMITS.min, panel.getBoundingClientRect().right - event.clientX))
            }
            onResize={setRight}
          />
          <div id='sandbox-panel-after' className='flex-none bg-card p-3' style={{ width: right }}>
            {right}px
          </div>
        </div>
      </Specimen>
      <Specimen
        wide
        label='a panel under the code (axis y): drag, ↑ ↓ (20px), Home and End (the limits), double-click (back to the first height)'
      >
        <div
          data-part='resizer-sample'
          className='flex h-[260px] w-full max-w-[880px] flex-col overflow-hidden rounded-xl border border-border text-xs text-muted-foreground'
        >
          <div className='min-h-0 flex-1 p-3'>the code</div>
          <Resizer
            id='sandbox-resizer-below'
            label='Resize the panel below'
            panelId='sandbox-panel-below'
            panel='after'
            axis='y'
            width={bottom}
            limits={HEIGHTS}
            initial={100}
            widthAt={(event, panel) =>
              Math.min(HEIGHTS.max, Math.max(HEIGHTS.min, panel.getBoundingClientRect().bottom - event.clientY))
            }
            onResize={setBottom}
          />
          <div id='sandbox-panel-below' className='flex-none bg-card p-3' style={{ height: bottom }}>
            {bottom}px
          </div>
        </div>
      </Specimen>
    </Panel>
  );
}

/** A picture to show: drawn from a theme's colors, so the source holds none of its own */
function samplePicture(): string {
  const { bg, accent } = themeNamed('andromeda-italic');
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='960' height='600'><rect width='960' height='600' fill='${bg}'/>` +
    `<circle cx='480' cy='300' r='160' fill='${accent}'/></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export function LightboxSpecimens() {
  const picture = useMemo(samplePicture, []);
  const [shown, setShown] = useState<string | null>(null);
  return (
    <Panel>
      <Specimen label='a picture: click it, then Esc, ×, or the dim closes it'>
        <button
          type='button'
          data-part='lightbox-open'
          aria-label='Show the picture'
          className='block overflow-hidden rounded-md border border-border'
          onClick={() => setShown(picture)}
        >
          <img src={picture} alt='' className='block h-[90px] w-[144px] object-cover' />
        </button>
        <Lightbox src={shown} onClose={() => setShown(null)} />
      </Specimen>
    </Panel>
  );
}
