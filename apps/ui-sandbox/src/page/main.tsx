// The sandbox's page: @quiver/ui's stylesheets in the order every app's entry imports them (from JS, never @imported
// into one: Tailwind would lower the tokens' color-mix()), the page's tooltips, and the view its URL names.
import { createRoot } from 'react-dom/client';
import '../ui/styles/tailwind.css';
import '@quiver/ui/styles/tokens.css';
import '@quiver/ui/styles/base.css';
import { applyTheme, themeNamed } from '@quiver/theme';
import { ErrorBoundary } from '@quiver/ui/ErrorBoundary.tsx';
import { motionReady } from '@quiver/ui/motion.ts';
import { installTooltips } from '@quiver/ui/tooltip.tsx';
import { applyZoom } from '@quiver/ui/zoom.ts';
import { Sandbox } from './Sandbox.tsx';
import { readView } from './url.ts';

const view = readView(location.search);
applyTheme(document.documentElement, themeNamed(view.theme));
applyZoom(document.documentElement, view.zoom);
installTooltips();
createRoot(document.getElementById('root')!).render(
  <ErrorBoundary app='ui-sandbox' what='the sandbox'>
    <Sandbox initial={view} />
  </ErrorBoundary>,
);
// what the page arrived with is drawn still; what the reader opens from here on may move
requestAnimationFrame(() => motionReady());
