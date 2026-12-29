import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('chatbot.html');
});

test('the arch has one failed question for every gold ray, with the same number of errors', async ({ page }) => {
  const goldPerRay = await page.locator('.explore .ray').evaluateAll((rays) => rays.map((ray) => ray.querySelectorAll('.x').length));
  const card = page.locator('.explore .card');
  const next = page.getByRole('button', { name: 'Next failed' });
  const shown: number[] = [];
  for (let i = 0; i < 14; i++) {
    await next.click();
    shown.push(Number((await card.innerText()).match(/wrong (\d) times?/i)![1]));
  }
  expect(shown.sort()).toEqual(goldPerRay.filter((gold) => gold > 0).sort());
  expect(shown.reduce((sum, times) => sum + times, 0)).toBe(39);
});

test('only the failed questions can be opened by tapping the arch', async ({ page }) => {
  const card = page.locator('.explore .card');
  const arch = page.locator('.explore .dome');
  const box = (await arch.boundingBox())!;
  await arch.click({ position: { x: box.width * 0.04, y: box.height * 0.95 } });
  await expect(card).toContainText('Refurbished Aurora');
  await arch.click({ position: { x: box.width * 0.97, y: box.height * 0.99 } });
  await expect(card).not.toContainText('Refurbished Aurora');
  await expect(card).toContainText('Failed question');
});

test('drawings appear on scroll only for people who accept motion', async ({ page }) => {
  await expect(page.locator('.wait, .go')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const drawing = page.locator('.panel svg').first();
  await expect(drawing).toHaveClass('wait');
  await drawing.scrollIntoViewIfNeeded();
  await expect(drawing).toHaveClass('go');
});

test('the result of the last test run is shown when it exists', async ({ page }) => {
  await page.route('**/results.json', (route) => route.fulfill({ json: {} }));
  await page.goto('/');
  await expect(page.locator('.last-run')).toBeHidden();
  await page.route('**/results.json', (route) => route.fulfill({ json: { date: '2027-01-02T10:00:00Z', passed: 12, url: 'https://example.com/run' } }));
  await page.reload();
  await expect(page.locator('.last-run')).toHaveText('Last test run before publishing: 2 January 2027. 12 tests passed. See the run');
});
