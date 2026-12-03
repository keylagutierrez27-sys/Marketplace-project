import { test as base, expect } from '@playwright/test';
import { withActors } from './support/actors.ts';
import type { Actors } from './support/actors.ts';

export const test = base.extend<{ actors: Actors }>({
  actors: async ({ browser, baseURL }, use) => {
    await withActors(browser, process.env.UNIMARKET_TEST_MODE === 'remote', use, baseURL);
  },
});
export { expect };
