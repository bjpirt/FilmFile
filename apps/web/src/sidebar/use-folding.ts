import { useState } from 'react';
import type { SectionName, SidebarPlace } from './sidebar-place.ts';
import {
  rememberedOpenSections,
  rememberOpenSections,
} from './sidebar-preference.ts';

/**
 * Which sections are unfolded (D127): those the person left so, which the
 * browser remembers, and the one holding the page they're on, until they
 * fold it or go elsewhere.
 */
export function useFolding(place: SidebarPlace | undefined) {
  const [open, setOpen] = useState(rememberedOpenSections);
  const at = place === undefined ? '' : `${place.section}/${place.item ?? ''}`;
  const [visit, setVisit] = useState({ at, folded: false });
  if (visit.at !== at) {
    setVisit({ at, folded: false });
  }

  const isOpen = (section: SectionName) =>
    open.includes(section) || (place?.section === section && !visit.folded);

  function toggle(section: SectionName) {
    const folding = isOpen(section);
    const others = open.filter((name) => name !== section);
    const next = folding ? others : [...others, section];
    rememberOpenSections(next);
    setOpen(next);
    if (place?.section === section) {
      setVisit({ at, folded: folding });
    }
  }

  return { isOpen, toggle };
}
