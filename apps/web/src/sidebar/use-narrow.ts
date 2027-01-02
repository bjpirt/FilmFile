import { useSyncExternalStore } from 'react';

// As the stylesheet's own: under 40rem the sidebar is over the page (FF-247).
const narrow = '(width < 40rem)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(narrow);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/** Whether the window is too narrow for the sidebar to be beside the page. */
export function useNarrow(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(narrow).matches,
  );
}
