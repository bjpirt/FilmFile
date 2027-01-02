import { sectionNames, type SectionName } from './sidebar-place.ts';

// Remembered in the browser as a convenience (D127). Storage can be missing or
// refuse access, e.g. in a private window, so the sidebar falls back to how it
// is at first.

// Named for the browse panel the sidebar replaced, so someone who had closed
// that finds the sidebar hidden.
const shownKey = 'filmfile.browsePanelOpen';
const openSectionsKey = 'filmfile.sidebarOpenSections';

const openAtFirst: readonly SectionName[] = ['rolls', 'events'];

export function rememberedSidebarShown(): boolean {
  try {
    return localStorage.getItem(shownKey) !== 'false';
  } catch {
    return true;
  }
}

export function rememberSidebarShown(shown: boolean): void {
  try {
    localStorage.setItem(shownKey, String(shown));
  } catch {
    // Not remembered this time; the buttons still work.
  }
}

export function rememberedOpenSections(): readonly SectionName[] {
  try {
    const stored = localStorage.getItem(openSectionsKey)?.split(',');
    return stored === undefined
      ? openAtFirst
      : sectionNames.filter((name) => stored.includes(name));
  } catch {
    return openAtFirst;
  }
}

export function rememberOpenSections(open: readonly SectionName[]): void {
  try {
    localStorage.setItem(openSectionsKey, open.join(','));
  } catch {
    // Not remembered this time; folding still works.
  }
}
