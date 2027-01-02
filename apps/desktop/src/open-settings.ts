import type { BrowserWindow } from 'electron';

// Moves the page as its own links do, without loading it again. A fixed
// script: nothing from outside is ever run in the page.
const goToSettings = `
  if (location.pathname !== '/settings') {
    history.pushState(null, '', '/settings');
    dispatchEvent(new PopStateEvent('popstate'));
  }
`;

/** Brings the window forward, if it's behind or minimised. */
export function bringForward(window: BrowserWindow): void {
  if (window.isMinimized()) {
    window.restore();
  }
  window.focus();
}

/**
 * "Settings…" in the menu (FF-254): the Settings page in FilmFile's window,
 * with Back going to the page before it. Waits for a page still loading.
 */
export async function openSettings(window: BrowserWindow): Promise<void> {
  bringForward(window);
  await window.webContents.executeJavaScript(goToSettings);
}
