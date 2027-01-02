// @vitest-environment happy-dom
import type { Event } from '@filmfile/contracts/events';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { App } from '../app.tsx';
import { navigate } from '../routing.tsx';
import {
  aFrame,
  aRoll,
  fakeArchive,
  type ArchiveContents,
} from '../testing/fake-archive.ts';
import { Sidebar } from './sidebar.tsx';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  setWidth(1024);
});

declare global {
  interface Window {
    /** What happy-dom, the tests' browser, adds to control it. */
    readonly happyDOM: {
      readonly setViewport: (viewport: { readonly width: number }) => void;
    };
  }
}

/** Makes the window this wide, as dragging its edge does. */
function setWidth(px: number) {
  act(() => {
    window.happyDOM.setViewport({ width: px });
  });
}

// As the service lists them: newest first.
const events: Event[] = [
  { slug: 'iceland', name: 'Iceland', date: '2026-09' },
  { slug: 'skye', name: 'Skye', date: '2025-06' },
  { slug: 'orkney', name: 'Orkney', date: '2024-06' },
];
const iceland = {
  ...aRoll('2026-014', { shot: '2026-09', event: 'iceland' }),
  camera: 'nikon-fe',
  lens: 'nikkor-50',
  film: 'hp5',
};
const skye = {
  ...aRoll('2025-003', { shot: '2025-06' }),
  camera: 'leica-m6',
  frames: [{ ...aFrame('1', '12340001.jpg'), event: 'skye' }],
};
const library: ArchiveContents = {
  rolls: [skye, iceland, aRoll('2026-015', { shot: null })],
  events,
  cameras: [
    { slug: 'nikon-fe', make: 'Nikon', model: 'FE' },
    { slug: 'leica-m6', make: 'Leica', model: 'M6' },
  ],
  lenses: [
    {
      slug: 'nikkor-50',
      make: 'Nikon',
      name: 'Nikkor',
      focalLength: 50,
      maxAperture: null,
    },
  ],
  films: [
    {
      slug: 'hp5',
      make: 'Ilford',
      name: 'HP5 Plus',
      iso: 400,
      type: 'black-and-white',
      format: '35mm',
    },
  ],
  sites: [
    {
      id: '01JC8Z7K3M00000000000000S1',
      slug: 'best-of-2026',
      name: 'Best of 2026',
      selection: { rules: [], excluded: [] },
    },
  ],
};

function openApp(at = '/', contents: ArchiveContents = library) {
  window.history.pushState(null, '', at);
  const archive = fakeArchive(contents);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <App api={archive.api} />
    </QueryClientProvider>,
  );
  return archive;
}

const sidebar = () => screen.getByRole('banner');
const heading = (title: string) =>
  within(sidebar()).getByRole('button', { name: title });
const unfolded = (title: string) =>
  heading(title).getAttribute('aria-expanded') === 'true';

/** A section's items as they read, "Iceland 1", once it's shown. */
async function itemsOf(title: string): Promise<(string | null)[]> {
  const section = await within(sidebar()).findByRole('region', { name: title });
  return within(section)
    .queryAllByRole('link')
    .map((link) => link.textContent.trim());
}

/** Everything marked as where the page is. */
function marked(): (string | null)[] {
  return Array.from(sidebar().querySelectorAll('[aria-current]'), (element) =>
    (element.getAttribute('aria-label') ?? element.textContent).trim(),
  );
}

async function loaded() {
  await screen.findByRole('banner');
  await within(sidebar()).findByRole('region', { name: 'Cameras' });
}

describe('what the sidebar lists', () => {
  test('the sections in order, with the rolls by year and the events with rolls, each with its count', async () => {
    openApp();
    await loaded();

    expect(
      within(sidebar())
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Rolls', 'Events', 'Sites', 'Cameras', 'Lenses', 'Film stocks']);
    expect(await itemsOf('Rolls')).toEqual([
      'All rolls 3',
      '2026 1',
      '2025 1',
      'No date 1',
    ]);
    // Through a frame's own event, too; Orkney has no rolls.
    expect(await itemsOf('Events')).toEqual([
      'All events',
      'Iceland 1',
      'Skye 1',
    ]);
  });

  test('the sites and equipment by name, once unfolded', async () => {
    openApp();
    await loaded();
    for (const title of ['Sites', 'Cameras', 'Lenses', 'Film stocks']) {
      fireEvent.click(heading(title));
    }

    await waitFor(async () => {
      expect(await itemsOf('Sites')).toEqual(['All sites', 'Best of 2026']);
    });
    expect(await itemsOf('Cameras')).toEqual(['Leica M6 1', 'Nikon FE 1']);
    expect(await itemsOf('Lenses')).toEqual(['Nikon Nikkor 50mm 1']);
    expect(await itemsOf('Film stocks')).toEqual(['Ilford HP5 Plus 400 1']);
  });

  test('no "No date" when every roll has one, and no section with nothing in it', async () => {
    openApp('/', { rolls: [aRoll('2026-001', { shot: '2026' })] });

    await waitFor(async () => {
      expect(await itemsOf('Rolls')).toEqual(['All rolls 1', '2026 1']);
    });
    expect(
      within(sidebar())
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Rolls', 'Events', 'Sites']);
  });

  test('the ways to everything when nothing can be loaded', async () => {
    const archive = fakeArchive(library);
    archive.stop();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Sidebar
          api={archive.api}
          over={false}
          chosen={() => undefined}
          button={null}
        />
      </QueryClientProvider>,
    );

    expect(await itemsOf('Rolls')).toEqual(['All rolls']);
    expect(await itemsOf('Events')).toEqual(['All events']);
    fireEvent.click(heading('Sites'));
    expect(await itemsOf('Sites')).toEqual(['All sites']);
    expect(
      within(sidebar()).getByRole('link', { name: 'Settings' }),
    ).toBeDefined();
  });

  test('a change made on a page, without a reload', async () => {
    openApp(`/rolls/${iceland.id}`);
    await loaded();
    fireEvent.click(heading('Cameras'));
    fireEvent.click(await screen.findByRole('button', { name: 'Actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Edit details' }));
    const form = await screen.findByRole('form', { name: 'Roll details' });
    fireEvent.change(within(form).getByLabelText('Camera'), {
      target: { value: 'leica-m6' },
    });
    fireEvent.click(within(form).getByRole('button', { name: /^Save/ }));

    await waitFor(async () => {
      expect(await itemsOf('Cameras')).toEqual(['Leica M6 2']);
    });
  });
});

describe('in a big library, where reading everything is slow', () => {
  test('a save waits for its own answer, not for the rolls to be read again', async () => {
    const [frame] = skye.frames;
    const at = `/rolls/${skye.id}/frames/${frame?.id ?? ''}`;
    const archive = openApp(at);
    await loaded();
    await screen.findByRole('heading', { level: 1, name: 'Frame 1' });
    archive.holdRollsList();

    fireEvent.keyDown(window, { key: '3' });
    fireEvent.keyDown(window, { key: '5' });

    await waitFor(() => {
      expect(
        archive.rolls.find(({ id }) => id === skye.id)?.frames[0]?.rating,
      ).toBe(5);
    });
  });

  test('a change to a frame shows at once on its event’s page', async () => {
    const [frame] = skye.frames;
    const archive = openApp(`/events/skye/frames/${frame?.id ?? ''}`);
    await loaded();
    await screen.findByRole('heading', { level: 1, name: /Frame 1/ });
    archive.holdRollsList();

    fireEvent.keyDown(window, { key: '4' });

    expect(
      await within(
        await screen.findByRole('list', { name: 'Filmstrip' }),
      ).findByRole('link', { name: /rated 4 of 5/ }),
    ).toBeDefined();
  });

  test('the sites are read only once their section is open', async () => {
    const archive = openApp();
    await loaded();
    expect(archive.gets('/api/sites')).toBe(0);

    fireEvent.click(heading('Sites'));

    await within(sidebar()).findByRole('link', { name: 'Best of 2026' });
  });
});

describe('where it leads', () => {
  test('a filter chosen on another page opens the rolls page on it, keeping the layout, grouping and sort', async () => {
    openApp('/?view=list&group=event&sort=shot&year=2025');
    await loaded();
    fireEvent.click(
      within(sidebar()).getByRole('link', { name: 'All events' }),
    );
    await screen.findByRole('heading', { level: 1, name: 'Events' });

    fireEvent.click(within(sidebar()).getByRole('link', { name: '2026 1' }));

    await screen.findByRole('heading', { level: 1, name: 'Rolls from 2026' });
    expect(window.location.search).toBe(
      '?view=list&group=event&sort=shot&year=2026',
    );
  });

  test('"No date" shows the rolls with no shot date', async () => {
    openApp();
    await loaded();

    fireEvent.click(within(sidebar()).getByRole('link', { name: 'No date 1' }));

    await screen.findByRole('heading', {
      level: 1,
      name: 'Rolls with no date',
    });
    expect(window.location.search).toBe('?view=grid&year=none');
    const main = within(screen.getByRole('main'));
    expect(main.getByRole('link', { name: '2026-015' })).toBeDefined();
    expect(main.queryByRole('link', { name: '2026-014' })).toBeNull();
  });

  test('one filter takes the place of another, and All rolls of any', async () => {
    openApp('/?view=grid&year=2026');
    await loaded();
    fireEvent.click(heading('Cameras'));

    fireEvent.click(
      within(sidebar()).getByRole('link', { name: 'Leica M6 1' }),
    );
    expect(window.location.search).toBe('?view=grid&camera=leica-m6');

    fireEvent.click(
      within(sidebar()).getByRole('link', { name: 'All rolls 3' }),
    );
    expect(window.location.search).toBe('?view=grid');
  });
});

describe('where you are', () => {
  test.each([
    ['/', 'All rolls 3'],
    ['/?year=2026', '2026 1'],
    ['/?year=none', 'No date 1'],
    ['/?camera=nikon-fe', 'Nikon FE 1'],
    ['/?film=hp5', 'Ilford HP5 Plus 400 1'],
    [`/rolls/${iceland.id}`, 'All rolls 3'],
    ['/rolls/new', 'All rolls 3'],
    ['/rolls/import', 'All rolls 3'],
    ['/events', 'All events'],
    ['/events/iceland', 'Iceland 1'],
    ['/events/orkney', 'All events'],
    ['/sites', 'All sites'],
    ['/sites/best-of-2026', 'Best of 2026'],
    ['/sites/gone', 'All sites'],
    ['/settings', 'Settings'],
  ])('on %s, only %s is marked', async (at, item) => {
    openApp(at);
    await loaded();

    await waitFor(() => {
      expect(marked()).toEqual([item]);
    });
  });
});

describe('folding', () => {
  test('Rolls and Events are open at first; what is changed is remembered', async () => {
    openApp('/settings');
    await loaded();
    expect(
      ['Rolls', 'Events', 'Sites', 'Cameras', 'Lenses', 'Film stocks'].filter(
        unfolded,
      ),
    ).toEqual(['Rolls', 'Events']);

    fireEvent.click(heading('Events'));
    fireEvent.click(heading('Lenses'));
    cleanup();
    openApp('/settings');
    await loaded();

    expect(
      ['Rolls', 'Events', 'Sites', 'Cameras', 'Lenses', 'Film stocks'].filter(
        unfolded,
      ),
    ).toEqual(['Rolls', 'Lenses']);
  });

  test('a folded section opens around the page you are on, and folds again when you leave', async () => {
    openApp('/settings');
    await loaded();
    expect(unfolded('Sites')).toBe(false);

    act(() => {
      navigate('/sites');
    });
    expect(unfolded('Sites')).toBe(true);

    act(() => {
      navigate('/settings');
    });
    expect(unfolded('Sites')).toBe(false);
  });

  test('folded around the page you are on, the heading is marked instead', async () => {
    openApp('/sites');
    await loaded();

    fireEvent.click(heading('Sites'));

    expect(unfolded('Sites')).toBe(false);
    expect(marked()).toEqual(['Sites']);
    fireEvent.click(heading('Sites'));
    expect(marked()).toEqual(['All sites']);
  });
});

describe('hiding it', () => {
  test('hides and shows it on every page, and remembers', async () => {
    openApp(`/rolls/${iceland.id}`);
    await loaded();

    fireEvent.click(screen.getByRole('button', { name: 'Hide the sidebar' }));

    expect(screen.queryByRole('banner')).toBeNull();
    const show = screen.getByRole('button', { name: 'Show the sidebar' });
    expect(show.title).toBe('Show the sidebar');
    expect(document.activeElement).toBe(show);
    act(() => {
      navigate('/events');
    });
    expect(screen.queryByRole('banner')).toBeNull();
    cleanup();
    openApp('/');
    fireEvent.click(
      await screen.findByRole('button', { name: 'Show the sidebar' }),
    );
    expect(screen.getByRole('banner')).toBeDefined();
  });

  test('is hidden for someone who had closed the browse panel', async () => {
    localStorage.setItem('filmfile.browsePanelOpen', 'false');

    openApp();

    await screen.findByRole('button', { name: 'Show the sidebar' });
    expect(screen.queryByRole('banner')).toBeNull();
  });
});

describe('in a narrow window', () => {
  const show = () => screen.getByRole('button', { name: 'Show the sidebar' });

  async function openNarrow(at = '/') {
    setWidth(600);
    openApp(at);
    await screen.findByRole('button', { name: 'Show the sidebar' });
  }

  test('it is hidden at first, and its button opens it with the keyboard in it', async () => {
    await openNarrow();
    expect(screen.queryByRole('banner')).toBeNull();

    fireEvent.click(show());

    expect(document.activeElement).toBe(
      within(sidebar()).getByRole('button', { name: 'Hide the sidebar' }),
    );
  });

  test('choosing something closes it; folding a section does not', async () => {
    await openNarrow();
    fireEvent.click(show());
    await loaded();
    fireEvent.click(heading('Cameras'));
    expect(screen.queryByRole('banner')).not.toBeNull();

    fireEvent.click(within(sidebar()).getByRole('link', { name: '2026 1' }));

    expect(screen.queryByRole('banner')).toBeNull();
    expect(window.location.search).toBe('?view=grid&year=2026');
  });

  test('a click on the page closes it, and does nothing else', async () => {
    await openNarrow();
    fireEvent.click(show());
    expect(screen.getByRole('main').inert).toBe(true);

    const behind = document.querySelector('.behind-sidebar');
    if (behind === null) {
      throw new Error('nothing behind the sidebar to click');
    }
    fireEvent.click(behind);

    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.getByRole('main').inert).toBe(false);
  });

  test('Esc closes only it, with the keyboard back on its button', async () => {
    const [frame] = skye.frames;
    await openNarrow(`/rolls/${skye.id}/frames/${frame?.id ?? ''}`);
    await screen.findByRole('heading', { level: 1, name: 'Frame 1' });
    fireEvent.click(show());

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: 'Escape',
    });

    expect(screen.queryByRole('banner')).toBeNull();
    expect(document.activeElement).toBe(show());
    expect(
      screen.getByRole('heading', { level: 1, name: 'Frame 1' }),
    ).toBeDefined();
  });

  test('widened again, it is as it was left', async () => {
    openApp();
    await loaded();

    setWidth(600);
    expect(screen.queryByRole('banner')).toBeNull();
    fireEvent.click(show());
    fireEvent.click(screen.getByRole('button', { name: 'Hide the sidebar' }));
    setWidth(1024);

    expect(screen.getByRole('banner')).toBeDefined();
  });
});
