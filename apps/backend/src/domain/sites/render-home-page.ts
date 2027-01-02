import { escapeHtml } from './escape-html.ts';
import { cardHtml, countOf } from './render-card.ts';
import { isOtherPhotos, shownDate, type SiteGroup } from './site-groups.ts';
import type { SiteOptions } from './site-options.ts';
import { sitePageShell } from './site-page-shell.ts';
import { yearAndMonth } from './year-and-month.ts';
import { eventSections } from './event-sections.ts';

/** What the home page says when the site has no photos. */
export const noPhotosText = 'This site has no photos yet.';

function eventCard(group: SiteGroup, options: SiteOptions): string {
  const { month } = yearAndMonth(shownDate(group, options));
  return cardHtml({
    href: group.path,
    heading: group.label.heading,
    level: 3,
    meta: [month, countOf(group.photos.length, 'photo')]
      .filter((part) => part !== undefined)
      .join(' · '),
    cover: group.best[0],
    root: '',
  });
}

/**
 * A site's home page (D107): its events under their years, newest first,
 * each a card with its cover (its highest rated photo), name, month and
 * count, leading to its page, and each year's frames in no event as "Other
 * 2026 photos" and so on. It shows no rolls.
 */
export function renderHomePage(
  events: readonly SiteGroup[],
  options: SiteOptions,
): string {
  const photos = events.reduce((sum, group) => sum + group.photos.length, 0);
  const named = events.filter((group) => !isOtherPhotos(group)).length;
  const body =
    events.length === 0
      ? `<p class="empty">${noPhotosText}</p>`
      : eventSections(events)
          .map(
            ({ heading, groups }) =>
              `<section class="year"><h2>${escapeHtml(heading)}</h2><ul class="cards">${groups.map((group) => eventCard(group, options)).join('')}</ul></section>`,
          )
          .join('\n');
  return sitePageShell({
    // A site with no title is still "Photographs" in the browser's tab.
    title: options.title === '' ? 'Photographs' : options.title,
    siteName: options.title,
    copyright: options.copyright,
    root: '',
    nameIsHeading: true,
    aside: `<p class="site-count">${[
      ...(named === 0 ? [] : [countOf(named, 'event')]),
      countOf(photos, 'photograph'),
    ].join(' · ')}</p>`,
    body,
  });
}
