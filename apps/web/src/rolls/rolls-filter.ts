import type { Roll } from '@filmfile/contracts/rolls';

/** The year chosen to show the rolls that have no shot date (FF-246). */
export const noDate = 'none';

/** One way into the rolls: all of them, or those from a year (or with no date), shot on a camera or with a lens, or of a film stock. */
export interface RollsFilter {
  /** Four digits, or {@link noDate}. */
  readonly year: string | undefined;
  readonly camera: string | undefined;
  readonly film: string | undefined;
  readonly lens: string | undefined;
}

export const everyRoll: RollsFilter = {
  year: undefined,
  camera: undefined,
  film: undefined,
  lens: undefined,
};

function fromYear(roll: Roll, year: string): boolean {
  return year === noDate
    ? roll.shot === null
    : roll.shot?.startsWith(year) === true;
}

export function matchesFilter(roll: Roll, filter: RollsFilter): boolean {
  return (
    (filter.year === undefined || fromYear(roll, filter.year)) &&
    (filter.camera === undefined || roll.camera === filter.camera) &&
    (filter.film === undefined || roll.film === filter.film) &&
    (filter.lens === undefined || roll.lens === filter.lens)
  );
}
