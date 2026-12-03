import { test, expect } from '../fixtures.ts';

test('contextos sintéticos aislados por actor sin solicitudes de red', async ({ actors }) => {
  await actors.owner.addCookies([{ name: 'synthetic-marker', value: 'fixture-only', domain: 'fixture.invalid', path: '/' }]);
  expect(await actors.owner.cookies()).toHaveLength(1);
  expect(await actors.buyer.cookies()).toEqual([]);
  expect(await actors.thirdParty.cookies()).toEqual([]);
  const page = await actors.owner.newPage();
  await page.setContent('<h1>Actor sintético</h1>');
  await expect(page.getByRole('heading')).toHaveText('Actor sintético');
  expect(actors.buyer.pages()).toHaveLength(0);
  expect(actors.thirdParty.pages()).toHaveLength(0);
});
