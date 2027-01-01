import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = ['index.html', 'chatbot.html', 'fairness.html', 'robustness.html', 'technical-file.html', 'home-design.html', 'testing-approach.html', 'web-security.html', 'live-interpreter.html'];
const missing = (page: Page) => page.evaluate(() => [...(window as unknown as { i18nMissing: Set<string> }).i18nMissing]);
const italian = async (page: Page, file: string) => {
  await page.goto(`${file}?lang=it`);
  await page.locator('html[data-translated="it"]').waitFor();
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const file of pages) {
  test(`${file} has every text in Italian, is accessible and fits the screen`, async ({ page }) => {
    await italian(page, file);
    await expect(page.locator('html')).toHaveAttribute('lang', 'it');
    expect(await missing(page)).toEqual([]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
}

test('the choice of language stays from page to page, and English comes back', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('button', { name: 'IT: Italiano' }).click();
  await expect(page.getByRole('heading', { name: 'Competenze' })).toBeVisible();
  await page.goto('fairness.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Un modello per i prestiti è equo?');
  await page.getByRole('button', { name: 'EN: English' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Is a loan model fair?');
});

test('texts that appear after a click are in Italian too', async ({ page }) => {
  await italian(page, 'index.html');
  await page.getByRole('button', { name: /Rompi il layout/ }).click();
  await expect(page.locator('.lab .summary')).toContainText('Rilascio bloccato');
  expect(await missing(page)).toEqual([]);

  await italian(page, 'chatbot.html');
  for (let step = 0; step < 14; step += 1) await page.getByRole('button', { name: 'Errore successivo' }).click();
  await expect(page.locator('.explore .card')).toContainText('Domanda sbagliata');
  expect(await missing(page)).toEqual([]);

  await italian(page, 'fairness.html');
  await page.getByRole('button', { name: 'Donne' }).click();
  await expect(page.getByText('6,6 punti in meno')).toBeVisible();

  await italian(page, 'robustness.html');
  for (const name of ['Lavoro mancante', 'Un’ora in più a settimana', 'Più guadagni da capitale', 'Marito ↔ Moglie', 'Casi insoliti']) {
    await page.getByRole('button', { name }).click();
  }
  await expect(page.getByText('4 risposte su 8 erano irragionevoli.', { exact: false })).toBeVisible();
  expect(await missing(page)).toEqual([]);

  await italian(page, 'technical-file.html');
  await page.getByRole('button', { name: 'Firma la dichiarazione' }).click();
  await expect(page.getByText('Non si può firmare')).toBeVisible();
  expect(await missing(page)).toEqual([]);
});

test('the date of the last test run is written in Italian', async ({ page }) => {
  await page.route('**/results.json', (route) => route.fulfill({ json: { date: '2026-12-29T14:50:00Z', passed: 182, url: 'https://github.com/' } }));
  await italian(page, 'index.html');
  await expect(page.locator('.last-run')).toHaveText('Ultimi test prima della pubblicazione: 29 dicembre 2026. 182 test superati. Vedi l’esecuzione');
});

test('on a phone the Italian first screen shows name and buttons', async ({ page }) => {
  test.skip(test.info().project.name === 'computer', 'For phones');
  await italian(page, 'index.html');
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Guarda i progetti' })).toBeInViewport({ ratio: 1 });
});

for (const file of pages) {
  test(`${file} has the language switch at the right edge, clear of the menu`, async ({ page }) => {
    await italian(page, file);
    const lang = (await page.locator('.lang').boundingBox())!;
    const width = await page.evaluate(() => document.documentElement.clientWidth);
    expect(width - (lang.x + lang.width)).toBeLessThanOrEqual(40);
    for (const link of await page.locator('.menu > a, .menu > .drop').all()) {
      const box = (await link.boundingBox())!;
      const apart = box.x + box.width <= lang.x || lang.x + lang.width <= box.x || box.y + box.height <= lang.y || lang.y + lang.height <= box.y;
      expect(apart).toBe(true);
    }
  });
}

test('the CV to download is in the language of the page', async ({ page, request }) => {
  for (const [lang, name, file] of [['en', 'Download my CV (PDF)', 'cv/tommaso-perilli-cv.pdf'], ['it', 'Scarica il CV (PDF)', 'cv/tommaso-perilli-cv-it.pdf']] as const) {
    await page.goto(`index.html?lang=${lang}`);
    if (lang === 'it') await page.locator('html[data-translated="it"]').waitFor();
    const links = page.getByRole('link', { name });
    await expect(links).toHaveCount(2);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', file);
    expect((await request.head(file)).ok()).toBe(true);
  }
});
