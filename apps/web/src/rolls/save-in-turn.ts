import type { QueryClient } from '@tanstack/react-query';

interface RollSaves {
  last: Promise<void>;
  waiting: number;
  /** Whether a read of the roll was stopped, to be done again after the saves. */
  readAgain: boolean;
}

const savesOf = new WeakMap<QueryClient, Map<string, RollSaves>>();

/**
 * Runs a roll's saves one after another, whichever page they're from, as each
 * goes against the version the last one left. Otherwise a frame hidden from
 * its thumbnail and another from the frame view straight after would clash.
 *
 * A read of the roll that began before a save finished could bring back what
 * it was before, so it's stopped, and done again once there's nothing to save.
 */
export function saveInTurn(
  queryClient: QueryClient,
  rollId: string,
  save: () => Promise<void>,
): Promise<void> {
  const rolls = savesOf.get(queryClient) ?? new Map<string, RollSaves>();
  savesOf.set(queryClient, rolls);
  const saves = rolls.get(rollId) ?? {
    last: Promise.resolve(),
    waiting: 0,
    readAgain: false,
  };
  rolls.set(rollId, saves);
  const query = { queryKey: ['rolls', rollId], exact: true };

  async function inTurn(): Promise<void> {
    try {
      await save();
    } finally {
      const read = queryClient.getQueryState(query.queryKey);
      // The first read of it has nothing to go back to, so it's left alone.
      if (read?.fetchStatus === 'fetching' && read.data !== undefined) {
        await queryClient.cancelQueries(query);
        saves.readAgain = true;
      }
      saves.waiting -= 1;
      if (saves.waiting === 0) {
        rolls.delete(rollId);
        if (saves.readAgain) {
          void queryClient.invalidateQueries(query);
        }
      }
    }
  }

  saves.waiting += 1;
  const turn = saves.last.then(inTurn);
  // A save that fails says so to its own caller, and doesn't stop the next.
  saves.last = turn.catch(() => undefined);
  return turn;
}
