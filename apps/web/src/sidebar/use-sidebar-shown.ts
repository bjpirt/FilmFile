import { useEffect, useState } from 'react';
import {
  rememberedSidebarShown,
  rememberSidebarShown,
} from './sidebar-preference.ts';
import { useNarrow } from './use-narrow.ts';

/**
 * Whether the sidebar is showing, and how: beside the page, as the person
 * left it, or in a narrow window over it, only until they're done with it
 * (FF-247).
 */
export function useSidebarShown() {
  const narrow = useNarrow();
  const [beside, setBeside] = useState(rememberedSidebarShown);
  const [over, setOver] = useState(false);
  // Hidden or shown by its button or Esc, so the keyboard follows it.
  const [byHand, setByHand] = useState(false);
  if (over && !narrow) {
    setOver(false);
  }

  function toggle() {
    setByHand(true);
    if (narrow) {
      setOver(!over);
    } else {
      rememberSidebarShown(!beside);
      setBeside(!beside);
    }
  }

  function close() {
    setByHand(false);
    setOver(false);
  }

  useEffect(() => {
    if (!over) {
      return;
    }
    // Before the page's own, so Esc closes only the sidebar.
    function onKey(event: KeyboardEvent) {
      const inPanel =
        event.target instanceof Element &&
        event.target.closest('[role="dialog"]') !== null;
      if (event.key === 'Escape' && !inPanel) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setByHand(true);
        setOver(false);
      }
    }
    window.addEventListener('keydown', onKey, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKey, { capture: true });
    };
  }, [over]);

  return {
    shown: narrow ? over : beside,
    /** Whether it's over the page, not beside it. */
    over,
    byHand,
    toggle,
    close,
  };
}
