export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A window's size and place when it isn't maximised, and whether it was. */
export interface WindowPlace {
  readonly bounds: Area;
  readonly maximised: boolean;
}

/** How big two areas' overlap is. */
function overlap(a: Area, b: Area): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return Math.max(width, 0) * Math.max(height, 0);
}

/** `from` moved as little as it takes to have `length` fit between `start` and `start + room`. */
function within(from: number, length: number, start: number, room: number) {
  return Math.min(Math.max(from, start), start + room - length);
}

/**
 * Where the window opens (FF-255): where it was, moved and made smaller only
 * as much as it takes to be wholly on a screen that's there. That's the screen
 * it was mostly on, or the main one if that has gone. Undefined the first
 * time, for the app's usual size in the system's choice of place.
 *
 * `screens` are the parts of each free for windows, the main one first.
 */
export function whereToOpen(
  remembered: WindowPlace | undefined,
  screens: readonly Area[],
): WindowPlace | undefined {
  const [main] = screens;
  if (remembered === undefined || main === undefined) {
    return undefined;
  }
  const { bounds, maximised } = remembered;
  const screen = screens.reduce(
    (best, next) =>
      overlap(bounds, next) > overlap(bounds, best) ? next : best,
    main,
  );
  const width = Math.min(bounds.width, screen.width);
  const height = Math.min(bounds.height, screen.height);
  return {
    bounds: {
      x: within(bounds.x, width, screen.x, screen.width),
      y: within(bounds.y, height, screen.y, screen.height),
      width,
      height,
    },
    maximised,
  };
}
