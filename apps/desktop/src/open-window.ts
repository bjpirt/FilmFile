import { BrowserWindow, shell } from 'electron';

/**
 * On a Mac, no title bar: the page runs to the top of the window, under the
 * close, minimise and zoom buttons (FF-248). The overlay tells the page's
 * stylesheet where they are, as `env(titlebar-area-x)` and so on, so the page
 * needs no telling it's in the app. As tall as the sidebar's top line.
 */
const macTitleBar: Electron.BrowserWindowConstructorOptions =
  process.platform === 'darwin'
    ? {
        titleBarStyle: 'hiddenInset',
        titleBarOverlay: { height: 44 },
      }
    : {};

/**
 * A window on the service's web UI, locked down as a browser tab is: no
 * Node.js and no preload in the page, which only talks to the service's API
 * (D54). Links and new windows going anywhere else open in the default
 * browser instead.
 */
export function openWindow(origin: string): BrowserWindow {
  const window = new BrowserWindow({
    width: 1280,
    height: 860,
    title: 'FilmFile',
    ...macTitleBar,
    // The UI's own background, so the window doesn't flash white as it loads.
    backgroundColor: '#111214',
    show: false,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  window.once('ready-to-show', () => {
    window.show();
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== origin) {
      event.preventDefault();
      openOutside(url);
    }
  });
  void window.loadURL(origin);
  return window;
}

/** Web links only: a page mustn't be able to open files or other apps. */
function openOutside(url: string): void {
  const { protocol } = new URL(url);
  if (protocol === 'https:' || protocol === 'http:') {
    void shell.openExternal(url);
  }
}
