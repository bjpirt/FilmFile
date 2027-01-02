import type { ApiClient } from '@filmfile/contracts/client';
import { SettingsPage } from './settings/settings-page.tsx';
import { SetUpPage } from './settings/set-up-page.tsx';
import { useSettings, type ReadSettings } from './settings/use-settings.ts';
import { EventPage } from './events/event-page.tsx';
import { EventsPage } from './events/events-page.tsx';
import { EventFramePage } from './frames/event-frame-page.tsx';
import { RollFramePage } from './frames/roll-frame-page.tsx';
import { ImportRollsPage } from './rolls/import-rolls-page.tsx';
import { NewRollPage } from './rolls/new-roll-page.tsx';
import { RollPage } from './rolls/roll-page.tsx';
import { SitePage } from './sites/site-page.tsx';
import { SitesPage } from './sites/sites-page.tsx';
import { RollsPage } from './rolls/rolls-page.tsx';
import { SidebarButton } from './sidebar/sidebar-button.tsx';
import { Sidebar } from './sidebar/sidebar.tsx';
import { useSidebarShown } from './sidebar/use-sidebar-shown.ts';
import { Link, usePath } from './routing.tsx';

const rollPath = /^\/rolls\/([0-9A-HJKMNP-TV-Z]{26})$/;
const sitePath = /^\/sites\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const eventPath = /^\/events\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const rollFramePath =
  /^\/rolls\/([0-9A-HJKMNP-TV-Z]{26})\/frames\/([0-9A-HJKMNP-TV-Z]{26})$/;
const eventFramePath =
  /^\/events\/([a-z0-9]+(?:-[a-z0-9]+)*)\/frames\/([0-9A-HJKMNP-TV-Z]{26})$/;

function Page({
  api,
  path,
  settings,
}: {
  readonly api: ApiClient;
  readonly path: string;
  readonly settings: ReadSettings;
}) {
  if (path === '/settings') {
    return <SettingsPage api={api} read={settings} />;
  }
  if (path === '/') {
    return <RollsPage api={api} />;
  }
  if (path === '/events') {
    return <EventsPage api={api} />;
  }
  if (path === '/sites') {
    return <SitesPage api={api} />;
  }
  const siteSlug = sitePath.exec(path)?.[1];
  if (siteSlug !== undefined) {
    return <SitePage api={api} slug={siteSlug} />;
  }
  if (path === '/rolls/new') {
    return <NewRollPage api={api} />;
  }
  if (path === '/rolls/import') {
    return <ImportRollsPage api={api} />;
  }
  const rollFrame = rollFramePath.exec(path);
  if (rollFrame?.[1] !== undefined && rollFrame[2] !== undefined) {
    return (
      <RollFramePage api={api} rollId={rollFrame[1]} frameId={rollFrame[2]} />
    );
  }
  const eventFrame = eventFramePath.exec(path);
  if (eventFrame?.[1] !== undefined && eventFrame[2] !== undefined) {
    return (
      <EventFramePage api={api} slug={eventFrame[1]} frameId={eventFrame[2]} />
    );
  }
  const eventSlug = eventPath.exec(path)?.[1];
  if (eventSlug !== undefined) {
    return <EventPage api={api} slug={eventSlug} />;
  }
  const rollId = rollPath.exec(path)?.[1];
  if (rollId !== undefined) {
    return <RollPage api={api} rollId={rollId} />;
  }
  return (
    <p>
      There is no page here. <Link to="/">All rolls</Link>
    </p>
  );
}

export function App({ api }: { readonly api: ApiClient }) {
  const path = usePath();
  const settings = useSettings(api);
  const sidebar = useSidebarShown();

  // Nothing but setting up until FilmFile is set up (D43).
  if (settings.data === undefined || settings.data === null) {
    return (
      <main className="page">
        {settings.isPending ? (
          <p>Loading…</p>
        ) : settings.isError ? (
          <p>Couldn't load the settings. Is the service running?</p>
        ) : (
          <SetUpPage api={api} />
        )}
      </main>
    );
  }

  return (
    <div className="app">
      {sidebar.shown && (
        <Sidebar
          api={api}
          over={sidebar.over}
          chosen={sidebar.close}
          button={
            <SidebarButton
              shown
              focused={sidebar.byHand}
              toggle={sidebar.toggle}
            />
          }
        />
      )}
      {sidebar.over && (
        // A click on the page closes the sidebar, and does nothing else.
        <div className="behind-sidebar" onClick={sidebar.close} />
      )}
      <main
        className={
          sidebar.shown && !sidebar.over ? 'page' : 'page sidebar-hidden'
        }
        inert={sidebar.over}
      >
        {(!sidebar.shown || sidebar.over) && (
          <SidebarButton
            shown={false}
            focused={sidebar.byHand && !sidebar.over}
            toggle={sidebar.toggle}
          />
        )}
        <Page api={api} path={path} settings={settings.data} />
      </main>
    </div>
  );
}
