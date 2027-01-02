import type { SitePhoto } from './site-photo.ts';

/** Photos, highest rated first, the earliest first among equals. */
export function byRating<T extends Pick<SitePhoto, 'rating'>>(
  photos: readonly T[],
): T[] {
  return [...photos].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
}
