import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const lang of ['en', 'it']) {
  test(`the live test behaves as it says (${lang})`, async ({ page }) => {
    await page.goto(`testing-approach.html?lang=${lang}`);
    if (lang === 'it') await page.locator('html[data-translated="it"]').waitFor();
    const act = (name: string) => page.locator(`[data-act="${name}"]`);
    const log = page.locator('.log');
    const done = () => expect(act('run')).toBeEnabled();

    await act('run').click();
    await done();
    await expect(log).toContainText('✓ passed');
    await expect(page.locator('.shot')).toContainText('€18.00');

    for (const cause of ['bug', 'test', 'data', 'env']) {
      await act('break').click();
      await done();
      await expect(log).toContainText('✗ line');
      await page.locator(`[data-cause="${cause}"]`).click();
      await expect(page.locator('.answer')).not.toContainText(lang === 'it' ? 'Non è questo' : 'Not this one');
    }

    await act('mutation').click();
    await done();
    await expect(log).toContainText('the total is not checked');
    await expect(log).toContainText('received "€20.00"');

    await act('repeat').click();
    await done();
    await expect(page.locator('[data-series="fixed"] .fail')).toHaveCount(4);
    await expect(page.locator('[data-series="smart"] .pass')).toHaveCount(10);

    await act('leak').click();
    await done();
    await expect(log).toContainText('a token is written in the log');

    await act('break').click();
    await done();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
    if (lang === 'it') expect(await page.evaluate(() => [...(window as unknown as { i18nMissing: Set<string> }).i18nMissing])).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('the six steps of a script can be followed', async ({ page }) => {
  await page.goto('testing-approach.html');
  await expect(page.locator('.path li')).toHaveCount(6);
  await page.getByRole('button', { name: 'Follow the script' }).click();
  await expect(page.locator('.path li.done')).toHaveCount(6);
});
