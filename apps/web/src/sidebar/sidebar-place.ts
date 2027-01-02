import { readAddress } from '../rolls/rolls-address.ts';

export const sectionNames = [
  'rolls',
  'events',
  'sites',
  'cameras',
  'lenses',
  'films',
] as const;

export type SectionName = (typeof sectionNames)[number];

/** Where a page is in the sidebar: a section, and the item in it. */
export interface SidebarPlace {
  readonly section: SectionName;
  /** A year, or an event's, site's or equipment's slug; undefined for the section as a whole, like "All rolls". */
  readonly item: string | undefined;
}

/** Where the rolls page is, by its filter. An address typed with several is at the first. */
function placeOfRolls(search: string): SidebarPlace {
  const { year, camera, lens, film } = readAddress(search);
  if (year !== undefined) {
    return { section: 'rolls', item: year };
  }
  if (camera !== undefined) {
    return { section: 'cameras', item: camera };
  }
  if (lens !== undefined) {
    return { section: 'lenses', item: lens };
  }
  if (film !== undefined) {
    return { section: 'films', item: film };
  }
  return { section: 'rolls', item: undefined };
}

/**
 * The place a page's address is in the sidebar. A roll, its frames, New roll
 * and the import are under "All rolls"; an event's frames are under the event.
 * Settings, and an address with no page, are nowhere in it.
 */
export function placeOf(
  path: string,
  search: string,
): SidebarPlace | undefined {
  if (path === '/') {
    return placeOfRolls(search);
  }
  const [, first, second] = path.split('/');
  if (first === 'rolls') {
    return { section: first, item: undefined };
  }
  if (first === 'events' || first === 'sites') {
    return { section: first, item: second };
  }
  return undefined;
}
