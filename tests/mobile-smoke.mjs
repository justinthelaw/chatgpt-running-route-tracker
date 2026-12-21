import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium, devices } from 'playwright';
import { startWorker } from './helpers/local-worker.mjs';

const routeName = 'Synthetic mobile smoke route';

test('mobile free draw saves and reloads with location denied', { timeout: 90_000 }, async t => {
  const { mf } = await startWorker(t);
  const origin = (await mf.ready).origin;
  const browser = await chromium.launch({ executablePath: process.env.TRACKER_CHROMIUM_PATH });
  t.after(() => browser.close());
  const errors = [];

  async function openMobile() {
    const context = await browser.newContext({
      ...devices['Pixel 7'],
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    context.setDefaultTimeout(15_000);
    await context.route('**/*', async route => {
      const requestOrigin = new URL(route.request().url()).origin;
      if (requestOrigin === 'https://tile.openstreetmap.org') {
        // A blank fixture exercises the normal map without contacting the tile service.
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>',
        });
      }
      if (requestOrigin !== origin) return route.abort();
      return route.continue({
        headers: { ...route.request().headers(), 'oai-authenticated-user-id': 'synthetic-mobile-runner' },
      });
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const { targetInfo: { browserContextId } } = await session.send('Target.getTargetInfo');
    await session.send('Browser.setPermission', {
      permission: { name: 'geolocation' }, setting: 'denied', origin, browserContextId,
    });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin);
    return { context, page };
  }

  const { context, page } = await openMobile();
  await page.getByText(/Location access is off/).waitFor();
  assert.equal(await page.locator('.location-pin').count(), 0);

  // Coordinate search works offline and avoids a live place lookup.
  const search = page.getByRole('searchbox');
  await search.fill('10.001, 20.004');
  await search.press('Enter');
  await page.getByRole('button', { name: 'Map coordinates' }).click();
  await page.locator('#new-route').tap();
  await page.getByRole('button', { name: 'Free draw' }).tap();
  const map = page.getByRole('region', { name: 'Worldwide running route map' });
  const bounds = await map.boundingBox();
  assert.ok(bounds);
  await map.tap({ position: { x: Math.round(bounds.width * .35), y: Math.round(bounds.height * .44) } });
  await map.tap({ position: { x: Math.round(bounds.width * .62), y: Math.round(bounds.height * .55) } });
  await page.getByText('2 points · Includes free-drawn segments').waitFor();
  await page.getByRole('textbox', { name: 'Route name' }).fill(routeName);
  await page.getByRole('button', { name: 'Save route' }).tap();
  await page.getByRole('button', { name: `View ${routeName}`, exact: true }).tap();
  await page.getByRole('button', { name: 'Ran', exact: true }).tap();
  await page.locator('#route-ran[aria-pressed="true"]').waitFor();
  await context.close();

  // A fresh browser context cannot recover the route from local storage.
  const { page: reloaded } = await openMobile();
  await reloaded.getByRole('button', { name: `View ${routeName}, Ran`, exact: true }).waitFor();
  assert.equal(await reloaded.locator('.location-pin').count(), 0);
  assert.deepEqual(errors, []);
});
