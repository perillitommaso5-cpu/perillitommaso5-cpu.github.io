import { test, expect } from '@playwright/test';

const ready = 'Ready to publish: all 6 checks passed.';
const problems = [
  { button: 'Break the layout', check: 'wider than your screen', explanation: 'I made the bottom of this page wider' },
  { button: 'Break a menu link', check: 'link inside the page', explanation: 'I added a typo' },
  { button: 'Lose the CV file', check: 'CV can be downloaded', explanation: 'does not exist' },
];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
});

test('the live checks pass on the real page', async ({ page }) => {
  await page.getByRole('button', { name: 'Run the checks' }).click();
  await expect(page.getByRole('status')).toHaveText(ready);
});

for (const { button, check, explanation } of problems) {
  test(`"${button}" is explained, makes its check fail and can be fixed`, async ({ page }) => {
    await page.getByRole('button', { name: button }).click();
    await expect(page.getByRole('status')).toHaveText('Release blocked: 5 passed, 1 failed.');
    await expect(page.getByText(explanation)).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: check })).toContainText('Failed');
    await page.getByRole('button', { name: 'Fix the problem' }).click();
    await expect(page.getByRole('status')).toHaveText(ready);
  });
}

test('choosing another problem fixes the first one', async ({ page }) => {
  await page.getByRole('button', { name: problems[0].button }).click();
  await page.getByRole('button', { name: problems[1].button }).click();
  await expect(page.getByRole('status')).toHaveText('Release blocked: 5 passed, 1 failed.');
});

test('the live checks are hidden without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Run the checks' })).toBeHidden();
  await context.close();
});
