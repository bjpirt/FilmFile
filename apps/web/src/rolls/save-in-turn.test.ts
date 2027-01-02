import { QueryClient } from '@tanstack/react-query';
import { describe, expect, test } from 'vitest';
import { saveInTurn } from './save-in-turn.ts';

const key = ['rolls', 'a-roll'];

describe('saveInTurn', () => {
  test('starts a save only once the one before it is done, even if that failed', async () => {
    const queryClient = new QueryClient();
    const first = Promise.withResolvers<undefined>();
    const order: string[] = [];

    const failing = saveInTurn(queryClient, 'a-roll', async () => {
      order.push('first starts');
      await first.promise;
    });
    const second = saveInTurn(queryClient, 'a-roll', () => {
      order.push('second starts');
      return Promise.resolve();
    });
    await saveInTurn(queryClient, 'another-roll', () => {
      order.push('another roll');
      return Promise.resolve();
    });
    expect(order).toEqual(['first starts', 'another roll']);

    first.reject(new Error('no service'));
    await expect(failing).rejects.toThrow('no service');
    await second;
    expect(order).toEqual(['first starts', 'another roll', 'second starts']);
  });

  test('a read begun before the save finished never replaces what it left', async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(key, 'version 1');
    const slowRead = Promise.withResolvers<string>();
    const reading = queryClient
      .query({ queryKey: key, queryFn: () => slowRead.promise, staleTime: 0 })
      .catch(() => undefined);

    await saveInTurn(queryClient, 'a-roll', () => {
      queryClient.setQueryData(key, 'version 2');
      return Promise.resolve();
    });
    slowRead.resolve('version 1');
    await reading;

    expect(queryClient.getQueryData(key)).toBe('version 2');
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  });
});
