import type { QueryClient } from '@tanstack/react-query';

/**
 * Reads a roll again after a change to it. The whole list is read again too,
 * without waiting for it: the sidebar shows it on every page, and it takes
 * half a second with several hundred rolls (FF-246).
 */
export async function reloadRoll(
  queryClient: QueryClient,
  rollId: string,
): Promise<void> {
  void queryClient.invalidateQueries({ queryKey: ['rolls'], exact: true });
  await queryClient.invalidateQueries({ queryKey: ['rolls', rollId] });
}
