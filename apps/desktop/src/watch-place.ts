import type { BrowserWindow } from 'electron';
import type { WindowPlace } from './where-to-open.ts';

/**
 * Follows a window, to say where it is when asked (FF-255): in full screen or
 * maximised, its size and place from before. In full screen, whether it's
 * maximised is whether it was before.
 */
export function watchPlace(window: BrowserWindow): () => WindowPlace {
  let maximised = window.isMaximized();
  window.on('maximize', () => {
    maximised = true;
  });
  window.on('unmaximize', () => {
    if (!window.isFullScreen()) {
      maximised = false;
    }
  });
  return () => ({ bounds: window.getNormalBounds(), maximised });
}
