import type { ApiClient } from '@filmfile/contracts/client';
import type { ReactNode } from 'react';
import { useCameras } from '../equipment/use-cameras.ts';
import { useFilmStocks } from '../equipment/use-film-stocks.ts';
import { useLenses } from '../equipment/use-lenses.ts';
import { useEvents } from '../events/use-events.ts';
import { readAddress, rememberedAddress } from '../rolls/rolls-address.ts';
import { useRolls } from '../rolls/use-rolls.ts';
import { Link, usePath, useSearch } from '../routing.tsx';
import { useSites } from '../sites/use-sites.ts';
import { SyncStatusButton } from '../sync/sync-status-button.tsx';
import { SidebarIcon } from './sidebar-icon.tsx';
import { placeOf, type SidebarPlace } from './sidebar-place.ts';
import { sidebarSections, type SidebarSection } from './sidebar-sections.ts';
import { useFolding } from './use-folding.ts';

/** Whether an item is where the page is. An event or site not in the list is under "All events" or "All sites". */
function marks(
  { name, items }: SidebarSection,
  place: SidebarPlace | undefined,
): (key: string | undefined) => boolean {
  if (place?.section !== name) {
    return () => false;
  }
  const unlisted =
    (name === 'events' || name === 'sites') &&
    !items.some((item) => item.key === place.item);
  return (key) => key === (unlisted ? undefined : place.item);
}

function Section({
  section,
  place,
  open,
  toggle,
}: {
  readonly section: SidebarSection;
  readonly place: SidebarPlace | undefined;
  readonly open: boolean;
  readonly toggle: () => void;
}) {
  const headingId = `sidebar-${section.name}`;
  const isCurrent = marks(section, place);
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId}>
        <button
          type="button"
          aria-expanded={open}
          // Folded around the page you're on, the heading says so instead.
          aria-current={
            !open && place?.section === section.name ? 'true' : undefined
          }
          onClick={toggle}
        >
          <SidebarIcon name={section.name} />
          <span>{section.title}</span>
          <SidebarIcon name="fold" size={14} />
        </button>
      </h2>
      {open &&
        section.items.map((item) => (
          <Link key={item.key ?? ''} to={item.to} current={isCurrent(item.key)}>
            <span>{item.label}</span>{' '}
            {item.count !== undefined && (
              <span className="muted">{item.count}</span>
            )}
          </Link>
        ))}
    </section>
  );
}

/**
 * The way to everything (D127), at the window's left edge on every page: the
 * rolls by year and by equipment, the events and the sites, in sections that
 * fold, with how the backup stands and Settings at its foot.
 */
export function Sidebar({
  api,
  over,
  chosen,
  button,
}: {
  readonly api: ApiClient;
  /** Whether it's over the page, in a narrow window, not beside it. */
  readonly over: boolean;
  /** Called when somewhere in it is chosen. */
  readonly chosen: () => void;
  /** The button that hides it. */
  readonly button: ReactNode;
}) {
  const path = usePath();
  const search = useSearch();
  const place = placeOf(path, search);
  const { isOpen, toggle } = useFolding(place);
  const sections = sidebarSections(
    {
      rolls: useRolls(api).data?.rolls,
      events: useEvents(api),
      sites: useSites(api, { enabled: isOpen('sites') }).data ?? [],
      cameras: useCameras(api),
      lenses: useLenses(api),
      films: useFilmStocks(api),
    },
    path === '/' ? readAddress(search) : rememberedAddress(),
  );

  return (
    <header
      className={over ? 'sidebar over' : 'sidebar'}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('a') !== null
        ) {
          chosen();
        }
      }}
    >
      <div className="sidebar-top">{button}</div>
      <nav aria-label="Main">
        {sections.map((section) => (
          <Section
            key={section.name}
            section={section}
            place={place}
            open={isOpen(section.name)}
            toggle={() => {
              toggle(section.name);
            }}
          />
        ))}
      </nav>
      <div className="sidebar-foot">
        <SyncStatusButton api={api} />
        <Link
          to="/settings"
          className="icon-button sidebar-settings"
          aria-label="Settings"
          title="Settings"
          current={path === '/settings'}
        >
          <SidebarIcon name="settings" size={20} />
        </Link>
      </div>
    </header>
  );
}
