import { useEffect, useRef } from 'react';
import { SidebarIcon } from './sidebar-icon.tsx';

/** Hides or shows the sidebar, named for what it will do. */
export function SidebarButton({
  shown,
  focused,
  toggle,
}: {
  /** Whether the sidebar is showing now. */
  readonly shown: boolean;
  /** Whether it takes the keyboard, in place of the other one, just used. */
  readonly focused: boolean;
  readonly toggle: () => void;
}) {
  const label = shown ? 'Hide the sidebar' : 'Show the sidebar';
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focused) {
      button.current?.focus();
    }
  }, [focused]);
  return (
    <button
      ref={button}
      type="button"
      className="icon-button sidebar-button"
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <SidebarIcon name="sidebar" size={22} />
    </button>
  );
}
