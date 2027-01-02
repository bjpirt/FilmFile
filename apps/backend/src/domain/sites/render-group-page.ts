import { escapeHtml } from './escape-html.ts';
import { countOf } from './render-card.ts';
import { photoRowsHtml } from './render-photo-rows.ts';
import { isOtherPhotos, shownDate, type SiteGroup } from './site-groups.ts';
import type { SiteOptions } from './site-options.ts';
import { allEventsLink, sitePageShell, tabTitle } from './site-page-shell.ts';

/** An event's page is a folder down, so its links climb one. */
const root = '../';

/** An event's neighbours on the home page. */
export interface Neighbours {
  readonly newer?: SiteGroup | undefined;
  readonly earlier?: SiteGroup | undefined;
}

function neighboursHtml({ newer, earlier }: Neighbours): string {
  const link = (group: SiteGroup, kind: 'newer' | 'earlier') => {
    const name = escapeHtml(group.label.heading);
    return `<a class="${kind}" href="${escapeHtml(group.label.file)}.html">${
      kind === 'newer'
        ? `<span>Newer</span> ← ${name}`
        : `<span>Earlier</span> ${name} →`
    }</a>`;
  };
  const links = [
    newer === undefined ? '' : link(newer, 'newer'),
    earlier === undefined ? '' : link(earlier, 'earlier'),
  ].join('');
  return links === ''
    ? ''
    : `\n<nav class="neighbours" aria-label="Other events">${links}</nav>`;
}

/**
 * An event's own page (D107): its name large with its date and count beside
 * it, its photos in rows that fill the width, each opening its own page
 * (D105), then the newer and earlier events.
 */
export function renderGroupPage(
  group: SiteGroup,
  options: SiteOptions,
  neighbours: Neighbours = {},
): string {
  // A year's other photos are named by their year already.
  const date = isOtherPhotos(group) ? undefined : shownDate(group, options);
  const meta = [date, countOf(group.photos.length, 'photo')]
    .filter((part) => part !== undefined)
    .map((part) => escapeHtml(part))
    .join(' · ');
  return sitePageShell({
    title: tabTitle(group.label.heading, options.title),
    siteName: options.title,
    copyright: options.copyright,
    root,
    nameIsHeading: false,
    aside: allEventsLink(root),
    body: `<div class="title-block"><h1>${escapeHtml(group.label.heading)}</h1><p class="group-meta">${meta}</p></div>
${photoRowsHtml(
  group.photos.map((_photo, index) => ({ group, index })),
  options,
)}${neighboursHtml(neighbours)}`,
  });
}
