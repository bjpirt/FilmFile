import type { Roll } from '@filmfile/contracts/rolls';
import type { QueryClient } from '@tanstack/react-query';

/** A roll as it was read, with the version to save changes against. */
export interface ReadRoll {
  readonly roll: Roll;
  readonly etag: string;
}

/**
 * Keeps a roll as a save left it, so every page shows it so at once, in the
 * rolls list too. The whole list is then read again without waiting for it:
 * the sidebar shows it on every page, and it takes half a second with several
 * hundred rolls (FF-246).
 */
export function keepRoll(queryClient: QueryClient, saved: ReadRoll): void {
  const { roll } = saved;
  queryClient.setQueryData<ReadRoll>(['rolls', roll.id], saved);
  queryClient.setQueryData<{ readonly rolls: readonly Roll[] }>(
    ['rolls'],
    (list) =>
      list === undefined
        ? undefined
        : {
            ...list,
            rolls: list.rolls.map((r) => (r.id === roll.id ? roll : r)),
          },
  );
  void queryClient.invalidateQueries({ queryKey: ['rolls'], exact: true });
}
