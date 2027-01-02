import { isOtherPhotos, type SiteGroup } from './site-groups.ts';
import type { SiteOptions } from './site-options.ts';

/**
 * What a photo is called where it can't be seen: its page's tab, its alt text
 * and its link in the filmstrip (D130). Its title, when it has one and Title
 * is ticked; else its event and place, which also tells photos apart. It
 * depends on the event's other photos, so it's worked out as the pages are
 * rendered and never kept in `site.json`, where one photo added would count
 * the rest as changed.
 */
export function photoName(
  group: SiteGroup,
  index: number,
  options: SiteOptions,
): string {
  const details = group.photos[index]?.details;
  if (
    options.captions.includes('title') &&
    details?.title !== undefined &&
    details.title !== ''
  ) {
    return details.title;
  }
  const place = `${String(index + 1)} of ${String(group.photos.length)}`;
  if (!isOtherPhotos(group)) {
    return `${group.label.heading}, photo ${place}`;
  }
  return options.captions.includes('shot') && details?.shot !== undefined
    ? `Photo ${place}, ${details.shot}`
    : `Photo ${place}`;
}
