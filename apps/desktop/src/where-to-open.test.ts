import { expect, test } from 'vitest';
import { whereToOpen } from './where-to-open.ts';

const laptop = { x: 0, y: 25, width: 1440, height: 875 };
const beside = { x: 1440, y: 0, width: 2560, height: 1415 };

test('the first time, the app’s usual size and place', () => {
  expect(whereToOpen(undefined, [laptop])).toBeUndefined();
});

test.each([
  ['on the main screen', { x: 100, y: 60, width: 900, height: 700 }],
  ['on another', { x: 1600, y: 100, width: 2000, height: 1200 }],
  ['filling it', beside],
])('where it was, %s', (_, bounds) => {
  for (const maximised of [true, false]) {
    expect(whereToOpen({ bounds, maximised }, [laptop, beside])).toEqual({
      bounds,
      maximised,
    });
  }
});

test.each([
  [
    'its screen gone: on the main one',
    { x: 1600, y: 100, width: 900, height: 700 },
    [laptop],
    { x: 540, y: 100, width: 900, height: 700 },
  ],
  [
    'its screen gone, and too big for the one there: as big as that',
    beside,
    [laptop],
    laptop,
  ],
  [
    'its screen smaller than it was: no larger than it',
    { x: 200, y: 100, width: 1400, height: 1000 },
    [{ x: 0, y: 25, width: 1280, height: 695 }],
    { x: 0, y: 25, width: 1280, height: 695 },
  ],
  [
    'partly off the screen: moved on to it',
    { x: -300, y: 700, width: 900, height: 600 },
    [laptop],
    { x: 0, y: 300, width: 900, height: 600 },
  ],
  [
    'across two screens: on the one it was mostly on',
    { x: 1240, y: 100, width: 1000, height: 700 },
    [laptop, beside],
    { x: 1440, y: 100, width: 1000, height: 700 },
  ],
])('%s', (_, bounds, screens, expected) => {
  expect(whereToOpen({ bounds, maximised: false }, screens)?.bounds).toEqual(
    expected,
  );
});
