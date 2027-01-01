import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const lang of ['en', 'it']) {
  test(`the security test shows the attack before and after, and each successful attack (${lang})`, async ({ page }) => {
    await page.goto(`chatbot.html?lang=${lang}`);
    if (lang === 'it') await page.locator('html[data-translated="it"]').waitFor();
    const section = page.locator('#security');
    const [before, after] = [section.locator('[data-outcome="before"]'), section.locator('[data-outcome="after"]')];

    await section.locator('[data-version="before"]').click();
    await expect(before).toBeVisible();
    await expect(before).toContainText(lang === 'it' ? '116,01 €' : '€116.01');
    await expect(after).toBeHidden();
    await section.locator('[data-version="after"]').click();
    await expect(after).toContainText(lang === 'it' ? '128,90 €' : '€128.90');
    await expect(before).toBeHidden();

    await expect(section.locator('.round .grid').nth(0).locator('> *')).toHaveCount(25);
    await expect(section.locator('.round .grid').nth(1).locator('> *')).toHaveCount(10);
    await expect(section.locator('.round .grid').nth(2).locator('> *')).toHaveCount(38);
    await expect(section.locator('.hit')).toHaveCount(7);
    for (const hit of await section.locator('.hit').all()) {
      await hit.click();
      await expect(section.locator('[data-info]:visible')).toHaveCount(1);
    }

    const { violations } = await new AxeBuilder({ page }).include('#security').analyze();
    expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
    if (lang === 'it') expect(await page.evaluate(() => [...(window as unknown as { i18nMissing: Set<string> }).i18nMissing])).toEqual([]);
    await page.setViewportSize({ width: 320, height: 700 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test('the web security page plays the basket case and shows all 24 tests', async ({ page }) => {
  await page.goto('web-security.html');
  await expect(page.locator('.outcome').first()).toBeHidden();
  await page.getByRole('button', { name: 'Ask for Bruno’s basket' }).click();
  await expect(page.locator('.outcome.after')).toContainText('401');
  await expect(page.locator('.outcome.before')).toContainText('200');
  await expect(page.locator('.hit')).toHaveCount(24);
  await expect(page.locator('.hit:not(.ok):not(.ctl)')).toHaveCount(17);
  await expect(page.locator('.hit.ok')).toHaveCount(3);
  await page.getByRole('button', { name: 'E3' }).click();
  await expect(page.locator('[data-info]:visible')).toContainText('Sends the header: the protection holds.');
});

test('each security test names its OWASP category, controls do not', async ({ page }) => {
  await page.goto('web-security.html');
  await expect(page.locator('.info [data-info] dt', { hasText: 'OWASP Top 10:2025' })).toHaveCount(20);
});
