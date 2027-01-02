import { escapeHtml } from './escape-html.ts';
import { shapeClass } from './photo-shape.ts';
import { photoName } from './photo-name.ts';
import type { SiteGroup } from './site-groups.ts';
import type { SiteOptions } from './site-options.ts';

/** A photo by its place in its event, which its page and name come from. */
export interface PlacedPhoto {
  readonly group: SiteGroup;
  readonly index: number;
}

/** The screens' widths a photo's `sizes` is written for: one column on a phone. */
const sizes = '(max-width: 40rem) 100vw, 25vw';

// The pages with rows are all a folder down, so their links climb one.
const root = '../';

function photoHtml(
  { group, index }: PlacedPhoto,
  options: SiteOptions,
): string {
  const photo = group.photos[index];
  const widest = photo?.images.at(-1);
  if (photo === undefined || widest === undefined) {
    return '';
  }
  const src = (path: string) => escapeHtml(root + path);
  const srcset = photo.images
    .map((image) => `${src(image.src)} ${String(image.width)}w`)
    .join(', ');
  const page = escapeHtml(
    `${root}events/${group.label.file}/${photo.file}.html`,
  );
  return `<figure class="photo ${shapeClass(photo)}"><a href="${page}"><img src="${src(photo.images[0]?.src ?? widest.src)}" srcset="${srcset}" sizes="${sizes}" width="${String(photo.width)}" height="${String(photo.height)}" alt="${escapeHtml(photoName(group, index, options))}" loading="lazy"></a></figure>`;
}

/** Photos in rows that fill the page's width, each opening its own page in its event (D105). */
export function photoRowsHtml(
  photos: readonly PlacedPhoto[],
  options: SiteOptions,
): string {
  return `<div class="grid">
${photos.map((photo) => photoHtml(photo, options)).join('\n')}
</div>`;
}
