import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('the menu shows one project at a time, also with the keyboard', async ({ page }) => {
  await expect(page.getByRole('tabpanel')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Chatbot' }).click();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Fairness' })).toBeFocused();
  await expect(page.getByRole('tabpanel', { name: 'Fairness' })).toBeVisible();
});

test('a link to a project opens it', async ({ page }) => {
  await page.goto('/#robustness');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Robustness' })).toHaveAttribute('aria-selected', 'true');
});

test('the fairness dots match the numbers', async ({ page }) => {
  await page.getByRole('tab', { name: 'Fairness' }).click();
  await page.getByRole('button', { name: 'Women' }).click();
  await expect(page.locator('#fairness .big-number')).toHaveText('54.2%');
  await expect(page.locator('#fairness .people .found')).toHaveCount(54);
});

test('a failed robustness test says so', async ({ page }) => {
  await page.getByRole('tab', { name: 'Robustness' }).click();
  await page.getByRole('button', { name: 'Missing job' }).click();
  await expect(page.locator('#robustness .outcome')).toContainText('Failed');
  await expect(page.locator('#robustness .outcome')).toContainText('4.7 points');
});

test('the declaration cannot be signed', async ({ page }) => {
  await page.getByRole('tab', { name: 'AI Act file' }).click();
  await page.getByRole('button', { name: 'Sign the declaration' }).click();
  await expect(page.locator('#technical-file .outcome')).toContainText('Cannot be signed');
  await expect(page.locator('#technical-file .criteria i')).toHaveCount(13);
  await expect(page.locator('#technical-file .criteria .fail')).toHaveCount(8);
});

test('without JavaScript all four projects are shown', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('.project')).toHaveCount(4);
  for (const project of await page.locator('.project').all()) await expect(project).toBeVisible();
  await context.close();
});
