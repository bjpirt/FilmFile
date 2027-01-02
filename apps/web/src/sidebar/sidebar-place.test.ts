import { expect, test } from 'vitest';
import { placeOf } from './sidebar-place.ts';

const rollId = '01JC8Z7K3M0000000002026014';

test.each([
  ['/', '', { section: 'rolls', item: undefined }],
  ['/', '?view=list&group=year', { section: 'rolls', item: undefined }],
  ['/', '?year=2026', { section: 'rolls', item: '2026' }],
  ['/', '?year=none', { section: 'rolls', item: 'none' }],
  ['/', '?camera=nikon-fe', { section: 'cameras', item: 'nikon-fe' }],
  ['/', '?lens=planar', { section: 'lenses', item: 'planar' }],
  ['/', '?film=hp5', { section: 'films', item: 'hp5' }],
  ['/', '?camera=nikon-fe&year=2026', { section: 'rolls', item: '2026' }],
  ['/rolls/new', '', { section: 'rolls', item: undefined }],
  ['/rolls/import', '', { section: 'rolls', item: undefined }],
  [`/rolls/${rollId}`, '', { section: 'rolls', item: undefined }],
  ['/events', '', { section: 'events', item: undefined }],
  ['/events/iceland', '', { section: 'events', item: 'iceland' }],
  [
    `/events/iceland/frames/${rollId}`,
    '',
    { section: 'events', item: 'iceland' },
  ],
  ['/sites', '', { section: 'sites', item: undefined }],
  ['/sites/best', '', { section: 'sites', item: 'best' }],
])('%s%s is in %o', (path, search, place) => {
  expect(placeOf(path, search)).toEqual(place);
});

test.each(['/settings', '/nowhere'])('%s is nowhere in it', (path) => {
  expect(placeOf(path, '')).toBeUndefined();
});
