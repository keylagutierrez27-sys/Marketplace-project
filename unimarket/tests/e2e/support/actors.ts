import type { Browser, BrowserContext } from '@playwright/test';

export type Actors = Record<'owner' | 'buyer' | 'thirdParty', BrowserContext>;

export async function withActors(browser: Browser, remote: boolean, use: (actors: Actors) => Promise<void>, baseURL?: string) {
  const opened: BrowserContext[] = [];
  try {
    const actors = {} as Actors;
    for (const role of ['owner', 'buyer', 'thirdParty'] as const) {
      actors[role] = await browser.newContext({
        storageState: { cookies: [], origins: [] },
        offline: !remote,
        acceptDownloads: false,
        serviceWorkers: 'block',
        ...(baseURL ? { baseURL } : {}),
      });
      opened.push(actors[role]);
    }
    await use(actors);
  } finally {
    await Promise.all(opened.map(context => context.close()));
  }
}
