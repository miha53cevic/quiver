// The page's entry: @quiver/ui's stylesheets in the usual order, then the page. The built site arrives as HTML
// (src/build.ts), which this takes over so its points and copy buttons work; the dev server's page arrives empty.
import '../ui/styles/tailwind.css';
import '@quiver/ui/styles/tokens.css';
import '@quiver/ui/styles/base.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { applyTheme, themeNamed } from '@quiver/theme';
import { Page } from './Page.tsx';

applyTheme(document.documentElement, themeNamed('andromeda-italic'));

const root = document.getElementById('root')!;
const page = (
  <StrictMode>
    <Page />
  </StrictMode>
);
if (root.firstElementChild) hydrateRoot(root, page);
else createRoot(root).render(page);
