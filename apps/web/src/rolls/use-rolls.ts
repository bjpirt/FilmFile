import type { ApiClient } from '@filmfile/contracts/client';
import { useQuery } from '@tanstack/react-query';

/** Every roll, and any that can't be read. */
export function useRolls(api: ApiClient) {
  return useQuery({
    queryKey: ['rolls'],
    queryFn: async () => {
      const { data } = await api.GET('/api/rolls');
      if (data === undefined) {
        throw new Error("Couldn't load the rolls.");
      }
      return data;
    },
  });
}
