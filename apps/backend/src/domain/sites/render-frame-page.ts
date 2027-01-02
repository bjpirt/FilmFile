import { escapeHtml } from './escape-html.ts';
import { photoName } from './photo-name.ts';
import { shotWithPath } from './shot-with.ts';
import type { SiteGroup } from './site-groups.ts';
import type { CaptionField, SiteOptions } from './site-options.ts';
import { allEventsLink, sitePageShell, tabTitle } from './site-page-shell.ts';
import type { SitePhoto } from './site-photo.ts';

/** A frame's page is two folders down: `events/<event>/<frame>.html`. */
const root = '../../';

/** A detail chosen for the site and known for the photo, else undefined. */
function chosen(
  photo: SitePhoto,
  options: SiteOptions,
  field: CaptionField,
): string | undefined {
  const text = photo.details[field];
  return options.captions.includes(field) && text !== undefined && text !== ''
    ? text
    : undefined;
}

/**
 * The line under the photo, only for a frame with a title (and Title ticked):
 * the title in bold, then its date shot when ticked.
 */
function captionHtml(photo: SitePhoto, options: SiteOptions): string {
  const title = chosen(photo, options, 'title');
  if (title === undefined) {
    return '';
  }
  const shot = chosen(photo, options, 'shot');
  return `<p class="caption"><strong>${escapeHtml(title)}</strong>${
    shot === undefined ? '' : ` <span>· ${escapeHtml(shot)}</span>`
  }</p>`;
}

/** The details under that, in a fixed order, with their labels. */
const detailLabels: readonly (readonly [CaptionField, string])[] = [
  ['shot', 'Date shot'],
  ['camera', 'Camera'],
  ['lens', 'Lens'],
  ['film', 'Film stock'],
];

/** A camera, lens or film stock leads to its page (D129); a date is only words. */
function linked(
  photo: SitePhoto,
  field: CaptionField,
  text: string,
  options: SiteOptions,
): string {
  const path =
    field === 'title' || field === 'shot'
      ? undefined
      : shotWithPath(photo, field, options);
  return path === undefined
    ? escapeHtml(text)
    : `<a href="${escapeHtml(root + path)}">${escapeHtml(text)}</a>`;
}

/**
 * The details chosen for the site, always shown, each a label over its
 * value; the date shot is among them only when there's no title line for it.
 */
function detailsHtml(
  photo: SitePhoto,
  options: SiteOptions,
  withCaption: boolean,
): string {
  const items = detailLabels.flatMap(([field, label]) => {
    const text = chosen(photo, options, field);
    return text === undefined || (field === 'shot' && withCaption)
      ? []
      : [
          `<div><dt>${label}</dt><dd>${linked(photo, field, text, options)}</dd></div>`,
        ];
  });
  return items.length === 0
    ? ''
    : `<dl class="frame-details">${items.join('')}</dl>`;
}

const pageOf = (photo: SitePhoto) => escapeHtml(`${photo.file}.html`);
const image = (path: string) => escapeHtml(root + path);

function stepHtml(
  photo: SitePhoto | undefined,
  kind: 'previous' | 'next',
): string {
  if (photo === undefined) {
    return '';
  }
  const [label, mark] =
    kind === 'previous' ? ['Previous frame', '‹'] : ['Next frame', '›'];
  return `<a class="step ${kind}" href="${pageOf(photo)}" aria-label="${label}">${mark}</a>`;
}

function filmstripHtml(
  group: SiteGroup,
  shown: SitePhoto,
  options: SiteOptions,
): string {
  const links = group.photos.map((photo, index) => {
    const thumb = photo.images[0]?.src;
    const current = photo === shown ? ' aria-current="page"' : '';
    const img =
      thumb === undefined
        ? ''
        : // Sized, so the strip is laid out (and centred) before they load.
          `<img src="${image(thumb)}" width="${String(photo.width)}" height="${String(photo.height)}" alt="" loading="lazy">`;
    return `<a href="${pageOf(photo)}" aria-label="${escapeHtml(photoName(group, index, options))}"${current}>${img}</a>`;
  });
  return `<nav class="filmstrip" aria-label="Filmstrip">${links.join('')}</nav>`;
}

/**
 * A frame's own page, like the app's frame view (D105, D107): a way back to
 * its event and its place there, a filmstrip of the event's frames, the photo
 * large between Previous and Next, its title (when it has one) and its other
 * details under it. On a phone or tablet the photo fills the screen with the
 * rest over it (D128), which the stylesheet does. Every link works without the
 * scripts, which add keys, swiping and hiding what's over the photo.
 */
export function renderFramePage(
  group: SiteGroup,
  index: number,
  options: SiteOptions,
): string {
  const photo = group.photos[index];
  const widest = photo?.images.at(-1);
  if (photo === undefined || widest === undefined) {
    return '';
  }
  const srcset = photo.images
    .map((size) => `${image(size.src)} ${String(size.width)}w`)
    .join(', ');
  const name = photoName(group, index, options);
  const caption = captionHtml(photo, options);
  const details = detailsHtml(photo, options, caption !== '');
  // The page's foot isn't shown over a phone's photo, so the notice is here too.
  const notice =
    options.copyright === ''
      ? ''
      : `<p class="frame-notice">${escapeHtml(options.copyright)}</p>`;
  const words = caption + details;
  const info =
    words + notice === ''
      ? ''
      : `<figcaption class="frame-info${words === '' ? ' only-notice' : ''}">${words}${notice}</figcaption>`;
  return sitePageShell({
    title: tabTitle(name, options.title),
    siteName: options.title,
    copyright: options.copyright,
    root,
    nameIsHeading: false,
    aside: allEventsLink(root),
    body: `<div class="frame-bar"><a class="back" href="../${escapeHtml(group.label.file)}.html">← ${escapeHtml(group.label.heading)}</a><p class="place">${String(index + 1)} / ${String(group.photos.length)}</p></div>
${filmstripHtml(group, photo, options)}
<div class="frame-stage">
<figure class="frame-figure"><div class="frame-photo">${stepHtml(group.photos[index - 1], 'previous')}<img src="${image(widest.src)}" srcset="${srcset}" sizes="100vw" width="${String(photo.width)}" height="${String(photo.height)}" alt="${escapeHtml(name)}">${stepHtml(group.photos[index + 1], 'next')}</div>${info}</figure>
</div>`,
    head: `<script src="${root}assets/details.js"></script>\n`,
    after: `<script src="${root}assets/site.js"></script>\n`,
  });
}
