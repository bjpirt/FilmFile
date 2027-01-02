import type { ApiClient } from '@filmfile/contracts/client';
import { useQuery } from '@tanstack/react-query';

/** Every site by name, each with how many frames are on it now. Counting them takes a second with several hundred rolls, so it can wait until they're shown. */
export function useSites(
  api: ApiClient,
  { enabled = true }: { readonly enabled?: boolean } = {},
) {
  return useQuery({
    enabled,
    queryKey: ['sites'],
    queryFn: async () => {
      const { data } = await api.GET('/api/sites');
      if (data === undefined) {
        throw new Error("Couldn't load the sites.");
      }
      return data.sites;
    },
  });
}
