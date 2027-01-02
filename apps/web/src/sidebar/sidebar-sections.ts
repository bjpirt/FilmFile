import type { Camera, FilmStock, Lens } from '@filmfile/contracts/equipment';
import type { Event } from '@filmfile/contracts/events';
import type { Roll } from '@filmfile/contracts/rolls';
import type { Site } from '@filmfile/contracts/sites';
import { cameraName } from '../equipment/use-cameras.ts';
import { filmStockName } from '../equipment/use-film-stocks.ts';
import { lensName } from '../equipment/use-lenses.ts';
import { eventsOfRoll } from '../events/frame-events.ts';
import { eventName } from '../events/use-events.ts';
import { addressOf, type RollsAddress } from '../rolls/rolls-address.ts';
import { everyRoll, noDate, type RollsFilter } from '../rolls/rolls-filter.ts';
import type { SectionName } from './sidebar-place.ts';

export interface SidebarItem {
  /** The item of a `SidebarPlace`; undefined for the section as a whole. */
  readonly key: string | undefined;
  readonly label: string;
  readonly to: string;
  /** How many rolls it has, for those that say. */
  readonly count?: number;
}

export interface SidebarSection {
  readonly name: SectionName;
  readonly title: string;
  readonly items: readonly SidebarItem[];
}

/** What the sidebar lists. Each is undefined, or empty, until it's loaded. */
export interface SidebarContents {
  readonly rolls: readonly Roll[] | undefined;
  readonly events: readonly Event[];
  readonly sites: readonly Pick<Site, 'slug' | 'name'>[];
  readonly cameras: readonly Camera[];
  readonly lenses: readonly Lens[];
  readonly films: readonly FilmStock[];
}

/** Each distinct value among the rolls, with how many rolls have it. */
function counted(
  values: readonly string[],
): { readonly key: string; readonly count: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts].map(([key, count]) => ({ key, count }));
}

function byLabel(a: SidebarItem, b: SidebarItem): number {
  return a.label.localeCompare(b.label, undefined, {
    sensitivity: 'base',
    numeric: true,
  });
}

/**
 * Everything in the sidebar (D127), in order. The items of Rolls, Cameras,
 * Lenses and Film stocks go to the rolls page with that filter, keeping the
 * layout, grouping and sort of `address`. Cameras, Lenses and Film stocks are
 * left out when no roll has one.
 */
export function sidebarSections(
  { rolls, events, sites, cameras, lenses, films }: SidebarContents,
  address: RollsAddress,
): readonly SidebarSection[] {
  const all = rolls ?? [];
  const rollsWith = (filter: Partial<RollsFilter>) =>
    addressOf({ ...address, ...everyRoll, ...filter });

  const undated = all.filter((roll) => roll.shot === null).length;
  const years = counted(
    all.flatMap((roll) => (roll.shot === null ? [] : [roll.shot.slice(0, 4)])),
  ).sort((a, b) => b.key.localeCompare(a.key));
  // Any event its frames are in, too (U17), in the events list's order: newest first (D32).
  const rollEvents = counted(all.flatMap((roll) => eventsOfRoll(roll))).sort(
    (a, b) =>
      events.findIndex((event) => event.slug === a.key) -
      events.findIndex((event) => event.slug === b.key),
  );

  const equipment = (
    name: 'cameras' | 'lenses' | 'films',
    title: string,
    detail: 'camera' | 'lens' | 'film',
    nameOf: (slug: string) => string | undefined,
  ): SidebarSection => ({
    name,
    title,
    items: counted(
      all.flatMap((roll) => {
        const slug = roll[detail];
        return slug === null ? [] : [slug];
      }),
    )
      .map(({ key, count }) => ({
        key,
        label: nameOf(key) ?? key,
        to: rollsWith({ [detail]: key }),
        count,
      }))
      .sort(byLabel),
  });

  const sections: readonly SidebarSection[] = [
    {
      name: 'rolls',
      title: 'Rolls',
      items: [
        {
          key: undefined,
          label: 'All rolls',
          to: rollsWith({}),
          ...(rolls === undefined ? {} : { count: rolls.length }),
        },
        ...years.map(({ key, count }) => ({
          key,
          label: key,
          to: rollsWith({ year: key }),
          count,
        })),
        ...(undated === 0
          ? []
          : [
              {
                key: noDate,
                label: 'No date',
                to: rollsWith({ year: noDate }),
                count: undated,
              },
            ]),
      ],
    },
    {
      name: 'events',
      title: 'Events',
      items: [
        { key: undefined, label: 'All events', to: '/events' },
        ...rollEvents.map(({ key, count }) => ({
          key,
          label: eventName(events, key) ?? key,
          to: `/events/${key}`,
          count,
        })),
      ],
    },
    {
      name: 'sites',
      title: 'Sites',
      items: [
        { key: undefined, label: 'All sites', to: '/sites' },
        ...sites.map(({ slug, name }) => ({
          key: slug,
          label: name,
          to: `/sites/${slug}`,
        })),
      ],
    },
    equipment('cameras', 'Cameras', 'camera', (slug) =>
      cameraName(cameras, slug),
    ),
    equipment('lenses', 'Lenses', 'lens', (slug) => lensName(lenses, slug)),
    equipment('films', 'Film stocks', 'film', (slug) =>
      filmStockName(films, slug),
    ),
  ];
  return sections.filter(({ items }) => items.length > 0);
}
