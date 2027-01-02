import { describe, expect, test } from 'vitest';
import { isFrameId } from '../shared/ids.ts';
import { photoName } from './photo-name.ts';
import { siteGroups } from './site-groups.ts';
import type { CaptionField } from './site-options.ts';
import type { PhotoDetails, SitePhoto } from './site-photo.ts';

const iceland = { key: 'iceland', heading: 'Iceland', file: 'iceland' };

function aPhoto(n: number, details: PhotoDetails, inEvent: boolean): SitePhoto {
  const frame = String(n).padStart(26, '0');
  if (!isFrameId(frame)) {
    throw new Error(`bad test data: ${frame}`);
  }
  return {
    frame,
    images: [],
    width: 3,
    height: 2,
    file: String(n),
    rating: null,
    roll: { key: 'r', heading: '2026-004 Westfjords', file: 'r' },
    ...(inEvent ? { event: iceland } : {}),
    details,
    shotWith: {},
  };
}

/** The name of the second of two photos in the same group. */
function nameOf(
  details: PhotoDetails,
  ticked: readonly CaptionField[],
  { inEvent = true } = {},
): string | undefined {
  const [group] = siteGroups([
    aPhoto(1, details.shot === undefined ? {} : { shot: '2026' }, inEvent),
    aPhoto(2, details, inEvent),
  ]);
  return (
    group && photoName(group, 1, { title: '', copyright: '', captions: ticked })
  );
}

const everything: PhotoDetails = { title: 'Black beach', shot: '14 Sep 2026' };

describe('a photo’s name', () => {
  test('is its title, when Title is ticked', () => {
    expect(nameOf(everything, ['title'])).toBe('Black beach');
    expect(nameOf(everything, ['title'], { inEvent: false })).toBe(
      'Black beach',
    );
  });

  test.each([
    ['its title isn’t ticked', everything, ['shot']],
    ['it has no title', { shot: '14 Sep 2026' }, ['title', 'shot']],
    ['its title is blank', { title: '' }, ['title']],
  ] as const)('is its event and place when %s', (_case, details, ticked) => {
    expect(nameOf(details, ticked)).toBe('Iceland, photo 2 of 2');
  });

  test('is its place alone in no event, with its date only when that’s ticked and known', () => {
    const inEvent = false;
    expect(nameOf(everything, [], { inEvent })).toBe('Photo 2 of 2');
    expect(nameOf(everything, ['shot'], { inEvent })).toBe(
      'Photo 2 of 2, 14 Sep 2026',
    );
    expect(nameOf({}, ['shot'], { inEvent })).toBe('Photo 2 of 2');
  });
});
