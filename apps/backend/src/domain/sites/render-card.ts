import { escapeHtml } from './escape-html.ts';
import type { SitePhoto } from './site-photo.ts';

/** A cover is cropped upright, about half the page wide at most. */
const coverSizes = '(max-width: 40rem) 90vw, 50vw';

/** "1 photo", "24 photos". */
export function countOf(n: number, one: string): string {
  return `${String(n)} ${one}${n === 1 ? '' : 's'}`;
}

/** A card leading to a page of photos: a cover, its name, and a line about it. */
export function cardHtml(card: {
  readonly href: string;
  readonly heading: string;
  /** Under a section's heading, or the page's own. */
  readonly level: 2 | 3;
  readonly meta: string;
  readonly cover: SitePhoto | undefined;
  /** The way up to the site's folder, where the images are. */
  readonly root: string;
}): string {
  const images = card.cover?.images ?? [];
  const src = (path: string) => escapeHtml(card.root + path);
  const img =
    images[0] === undefined
      ? ''
      : `<img class="cover" src="${src(images[0].src)}" srcset="${images
          .map((image) => `${src(image.src)} ${String(image.width)}w`)
          .join(', ')}" sizes="${coverSizes}" alt="" loading="lazy">`;
  const tag = `h${String(card.level)}`;
  return `<li class="card"><a href="${escapeHtml(card.href)}">${img}<${tag}>${escapeHtml(card.heading)}</${tag}><p>${escapeHtml(card.meta)}</p></a></li>`;
}
