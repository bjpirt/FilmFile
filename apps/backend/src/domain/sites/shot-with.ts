import { byRating } from './by-rating.ts';
import type { PlacedPhoto } from './render-photo-rows.ts';
import type { SiteGroup } from './site-groups.ts';
import type { SiteOptions } from './site-options.ts';
import type { ShotWith, SitePhoto } from './site-photo.ts';

/** What a photo was shot with that has pages on a site (D129). */
export type ShotWithKind = keyof ShotWith;

/** Each kind's folder on a site and the words for all of it. */
export const shotWithKinds = {
  camera: { folder: 'cameras', heading: 'Cameras', one: 'camera' },
  lens: { folder: 'lenses', heading: 'Lenses', one: 'lens' },
  film: { folder: 'films', heading: 'Film stocks', one: 'film stock' },
} as const satisfies Record<
  ShotWithKind,
  { readonly folder: string; readonly heading: string; readonly one: string }
>;

/** One camera, lens or film stock, and everything on the site shot with it. */
export interface ShotWithGroup {
  readonly kind: ShotWithKind;
  readonly name: string;
  /** Its page, relative to the site's folder. */
  readonly path: string;
  /** In the order the events are given, and each event's own. */
  readonly photos: readonly PlacedPhoto[];
  /** Its highest rated photo, the first among equals. */
  readonly cover: SitePhoto | undefined;
}

/** The page of every camera, lens or film stock: its folder's own. */
export function allOfKindPath(kind: ShotWithKind): string {
  return `${shotWithKinds[kind].folder}/index.html`;
}

/**
 * The page of what a photo was shot with, relative to the site's folder;
 * none when it isn't known or its detail isn't ticked for the site.
 */
export function shotWithPath(
  photo: SitePhoto,
  kind: ShotWithKind,
  options: SiteOptions,
): string | undefined {
  const slug = photo.shotWith[kind];
  if (slug === undefined || !options.captions.includes(kind)) {
    return undefined;
  }
  // A slug never starts with `_`, so this can't be another's page.
  const file = slug === 'index' ? '_index' : slug;
  return `${shotWithKinds[kind].folder}/${file}.html`;
}

/** Each camera (or lens, or film stock) the site's photos were shot with, by name. */
export function shotWithGroups(
  events: readonly SiteGroup[],
  kind: ShotWithKind,
  options: SiteOptions,
): ShotWithGroup[] {
  const groups = new Map<
    string,
    { name: string; photos: PlacedPhoto[]; shown: SitePhoto[] }
  >();
  for (const group of events) {
    for (const [index, photo] of group.photos.entries()) {
      const path = shotWithPath(photo, kind, options);
      const name = photo.details[kind];
      if (path === undefined || name === undefined) {
        continue;
      }
      const found = groups.get(path) ?? { name, photos: [], shown: [] };
      found.photos.push({ group, index });
      found.shown.push(photo);
      groups.set(path, found);
    }
  }
  return [...groups]
    .map(([path, { name, photos, shown }]) => ({
      kind,
      name,
      path,
      photos,
      cover: byRating(shown)[0],
    }))
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'en', {
        sensitivity: 'base',
        numeric: true,
      }),
    );
}
