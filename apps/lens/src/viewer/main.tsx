// lens viewer: the page's entry point, bundled by Bun.build when the server starts (see bundle.ts).
// What belongs to the document rather than to a component is set up here: the global
// listeners, and the store subscriptions that keep the document in step with the state.

import { createRoot } from 'react-dom/client';
// Tailwind's entry names the layers, so it comes first; then the design tokens and the page's base styles
import '../ui/styles/tailwind.css';
import '@quiver/ui/styles/tokens.css';
import '@quiver/ui/styles/base.css';
import '../ui/styles/app.css';
import { App } from './components/App.tsx';
import { ErrorBoundary } from '@quiver/ui/ErrorBoundary.tsx';
import { getState, subscribe, update, type LensState } from './store.ts';
import { applyTheme } from '@quiver/theme';
import { CODE_SIZE_DEFAULT } from './codeSize.ts';
import { cleanCodeFont, codeFontValue } from './codeFont.ts';
import { applyZoom } from '@quiver/ui/zoom.ts';
import { stampWatcher } from './actions/views.ts';
import { openFirstTreeFile } from './actions/tabs.ts';
import { askWatcher } from './ask/rail.ts';
import { dropForeignSelection, onSelectionChange } from './ask/selection.ts';
import { onKeyDown } from './keys.ts';
import { onPreviewMessage } from './actions/previews.ts';
import { onContextMenu } from './actions/codeMenu.ts';
import { hideLspHover, onCodeClick, onCodePointerMove, onScrollHide } from './actions/lsp.ts';
import { check, watch } from '../ui/poll.ts';
import { motionReady } from '@quiver/ui/motion.ts';
import { installTooltips } from '@quiver/ui/tooltip.tsx';
import { measureLoad } from './actions/timings.ts';

/**
 * The document follows the state: the theme's colors (the tokens' inputs), the code's size and font, the UI's zoom, the tab title, the Ask selection's change.
 * The chrome's colors are mixed from the code theme's (@quiver/ui/styles/tokens.css), and a light theme also flips the
 * fixed colors (diff, signals) to their light set. The server writes the same on the page it sends.
 */
function syncDocument(state: LensState, previous: LensState | null) {
  const { fg, bg, accent, diff, chrome, label } = state.data;
  // the theme's colors, its diff colors (tokens.css builds the rows' and lens's red and green from them;
  // none: VS Code's defaults) and its workbench colors for the chrome (none: lens's own mixes)
  const data = previous?.data;
  if (
    !data ||
    data.fg !== fg ||
    data.bg !== bg ||
    data.accent !== accent ||
    data.diff !== diff ||
    data.chrome !== chrome
  ) {
    applyTheme(document.documentElement, { fg, bg, accent, diff, chrome });
  }
  // the code's size: at the default the token itself rules
  if (!previous || previous.codeSize !== state.codeSize) {
    const root = document.documentElement;
    if (state.codeSize === CODE_SIZE_DEFAULT) root.style.removeProperty('--text-code');
    else root.style.setProperty('--text-code', state.codeSize + 'px');
  }
  // the code's font: none usable (empty, or mid-typing something lens won't use) and the token rules
  if (!previous || previous.codeFont !== state.codeFont) {
    const root = document.documentElement;
    const font = cleanCodeFont(state.codeFont);
    if (font === '') root.style.removeProperty('--font-code');
    else root.style.setProperty('--font-code', codeFontValue(font));
  }
  // the whole page's zoom: the server wrote it on the page too, so this changes nothing at start
  if (!previous || previous.uiZoom !== state.uiZoom) applyZoom(document.documentElement, state.uiZoom);
  // PR mode: "owner/repo#N — title" in the tab title too
  if (!previous || previous.data.label !== label) document.title = label ? 'lens — ' + label : 'lens';
  // a selection from another change goes when the reader opens a different one
  dropForeignSelection(state);
}

document.addEventListener('keydown', onKeyDown);
document.addEventListener('selectionchange', onSelectionChange);
// a right-click on a line of code: lens's own menu (Ask, Note, Copy) instead of the browser's
document.addEventListener('contextmenu', onContextMenu);
// TypeScript on the code, while it's on: a name's card on hover, ⌘-click to its definition (actions/lsp.ts)
document.addEventListener('pointermove', onCodePointerMove);
document.addEventListener('click', onCodeClick, true);
// the card sits where the name was drawn: anything that moves the code or takes the reader elsewhere ends it
document.addEventListener('scroll', onScrollHide, true);
document.addEventListener('keydown', hideLspHover);
// the preview frames' clicks and heights (actions/previews.ts)
window.addEventListener('message', onPreviewMessage);
subscribe(syncDocument);

openFirstTreeFile();
syncDocument(getState(), null);
const { data } = getState();
// what the page watches by asking again (poll.ts): the chat, while it is open or a question waits,
// and whether the summary or the code moved on
watch(askWatcher);
watch(stampWatcher);
if (getState().ask.open) void check(askWatcher.id);
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary app='lens' what='the review'>
    <App />
  </ErrorBoundary>,
);
// what the page arrives with is drawn still; what appears after may move
motionReady();
installTooltips();
measureLoad();
// opened on the review (`--summary`): the panel open, whatever was left closed
if (location.hash === '#summary' && data.summary) update({ panelClosed: false });
