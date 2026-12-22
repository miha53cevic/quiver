// The app's main process: one window, one page with the tabs in it. Git runs here (src/git), one
// repository session per tab (src/repo); the page only asks (src/shared/contract.ts).

import { app, dialog } from 'electron';
import { setAppMenu } from './menu.ts';
import { runSmoke } from './smoke.ts';
import { lockDown, registerAppScheme } from './security.ts';
import { Settings, sprigHome } from './settings.ts';
import { Store } from './store.ts';
import { checkDaily, electronParts, Updater } from '@quiver/update/bundle';
import { AppWindow, themeHtml } from './window.ts';
import { APP, SOURCE_URL } from '../shared/release.ts';

// this file, bundled, is dist/main.mjs: the page and the preload sit next to it
const distDir = import.meta.dirname;

if (process.env.SPRIG_APP_DATA) app.setPath('userData', process.env.SPRIG_APP_DATA);
// the smoke run takes pictures: a covered window must keep drawing
if (process.env.SPRIG_SMOKE) {
  app.commandLine.appendSwitch('disable-features', 'MacWebContentsOcclusion');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
}
registerAppScheme();

let window: AppWindow | null = null;

async function start(): Promise<void> {
  const home = sprigHome();
  const settings = new Settings(home);
  const store = new Store(home);
  const version = app.getVersion();
  app.setAboutPanelOptions({
    applicationName: 'sprig',
    applicationVersion: version,
    copyright: 'AGPL-3.0 · source at ' + SOURCE_URL,
    website: SOURCE_URL,
  });
  const updater = new Updater({
    ...electronParts(app),
    app: APP,
    changed: () => window?.core.changed(),
    daily: () => settings.get().dailyUpdateCheck,
    checkedAt: () => store.updateCheckedAt(),
    setCheckedAt: (at) => store.setUpdateCheckedAt(at),
  });
  lockDown(
    distDir,
    (login) => window?.core.avatars.picture(login) ?? null,
    () => themeHtml(settings.get().theme),
  );
  window = new AppWindow(distDir, settings, store, updater, version);
  setAppMenu(window);
  if (process.env.SPRIG_SMOKE) {
    void runSmoke(window, process.env.SPRIG_SMOKE);
    return;
  }
  checkDaily(updater);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!window) return;
    if (window.win.isMinimized()) window.win.restore();
    window.win.focus();
  });
  app.on('window-all-closed', () => app.quit());
  void app
    .whenReady()
    .then(start)
    .catch((error: Error) => {
      dialog.showErrorBox("sprig couldn't start", error.message);
      app.exit(1);
    });
}
