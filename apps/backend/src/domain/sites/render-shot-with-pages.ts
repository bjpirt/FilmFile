import { escapeHtml } from './escape-html.ts';
import { cardHtml, countOf } from './render-card.ts';
import { photoRowsHtml } from './render-photo-rows.ts';
import { shotWithKinds, type ShotWithGroup } from './shot-with.ts';
import type { SiteOptions } from './site-options.ts';
import { allEventsLink, sitePageShell, tabTitle } from './site-page-shell.ts';

// `cameras/<camera>.html` and `cameras/index.html` are both a folder down.
const root = '../';

function page(
  heading: string,
  meta: string,
  rest: string,
  options: SiteOptions,
) {
  return sitePageShell({
    title: tabTitle(heading, options.title),
    siteName: options.title,
    copyright: options.copyright,
    root,
    nameIsHeading: false,
    aside: allEventsLink(root),
    body: `<div class="title-block"><h1>${escapeHtml(heading)}</h1><p class="group-meta">${meta}</p></div>
${rest}`,
  });
}

/** Everything on the site shot with one camera, lens or film stock, from every event (D129). */
export function renderShotWithPage(
  group: ShotWithGroup,
  options: SiteOptions,
): string {
  return page(
    group.name,
    `${countOf(group.photos.length, 'photo')} · <a href="index.html">All ${shotWithKinds[group.kind].heading.toLowerCase()}</a>`,
    photoRowsHtml(group.photos, options),
    options,
  );
}

/** Every camera, lens or film stock the site's photos were shot with, each a card leading to its page (D129). */
export function renderAllShotWithPage(
  kind: ShotWithGroup['kind'],
  groups: readonly ShotWithGroup[],
  options: SiteOptions,
): string {
  const { heading, one } = shotWithKinds[kind];
  const cards = groups.map((group) =>
    cardHtml({
      href: root + group.path,
      heading: group.name,
      level: 2,
      meta: countOf(group.photos.length, 'photo'),
      cover: group.cover,
      root,
    }),
  );
  return page(
    heading,
    groups.length === 1
      ? `1 ${one}`
      : `${String(groups.length)} ${heading.toLowerCase()}`,
    `<ul class="cards">${cards.join('')}</ul>`,
    options,
  );
}
