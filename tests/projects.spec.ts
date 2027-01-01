import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = ['chatbot.html', 'fairness.html', 'robustness.html', 'technical-file.html', 'web-security.html', 'home-design.html', 'live-interpreter.html'];

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

for (const file of pages) {
  test(`${file} loads cleanly, is accessible and fits the screen`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => { if (response.status() >= 400) problems.push(response.url()); });
    await page.goto(file);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map((node) => node.target.join(' ')) }))).toEqual([]);
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
    await expect(page.getByRole('link', { name: /^(Chatbot|Fairness|Robustness|AI Act file|Web security|Home design|Interpreter)$/ }).and(page.locator('[aria-current="page"]'))).toHaveCount(1);
    expect(problems).toEqual([]);
  });
}

test('the fairness dots match the numbers', async ({ page }) => {
  await page.goto('fairness.html');
  await page.getByRole('button', { name: 'Women' }).click();
  await expect(page.locator('.big-number')).toHaveText('54.2%');
  await expect(page.locator('.people .found')).toHaveCount(54);
});

test('a failed robustness test says so', async ({ page }) => {
  await page.goto('robustness.html');
  await page.getByRole('button', { name: 'Missing job' }).click();
  await expect(page.locator('.outcome')).toContainText('Failed');
  await expect(page.locator('.outcome')).toContainText('4.7 points');
});

test('each version of the interpreter shows its own wait', async ({ page }) => {
  await page.goto('live-interpreter.html');
  for (const [name, wait, heard] of [['Cut at pauses', '11 s', 'nothing until the end'], ['Groups of words', '3.0 s', 'real is a new feature'], ['Groups with context', '2.9 s', 'in real time']] as const) {
    await page.getByRole('button', { name }).click();
    await expect(page.locator('.big-number')).toHaveText(wait);
    await expect(page.locator('.detail')).toContainText(heard);
  }
});

test('the declaration cannot be signed', async ({ page }) => {
  await page.goto('technical-file.html');
  await page.getByRole('button', { name: 'Sign the declaration' }).click();
  await expect(page.locator('.outcome')).toContainText('Cannot be signed');
  await expect(page.locator('.criteria i')).toHaveCount(13);
  await expect(page.locator('.criteria .fail')).toHaveCount(8);
});

test('without JavaScript each project can still be read', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  for (const file of pages) {
    await page.goto(file);
    await expect(page.getByRole('term').filter({ hasText: 'Result' })).toBeVisible();
  }
  await context.close();
});

test('"Projects" in the menu lists the seven projects', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation');
  const chatbot = menu.getByRole('link', { name: 'Chatbot' });
  await expect(chatbot).toBeHidden();
  await menu.getByRole('link', { name: 'Projects', exact: true }).focus();
  for (const name of ['Chatbot', 'Fairness', 'Robustness', 'AI Act file', 'Web security', 'Home design', 'Interpreter']) await expect(menu.getByRole('link', { name })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(chatbot).toBeHidden();
  await menu.getByRole('link', { name: 'Skills' }).focus();
  await menu.getByRole('link', { name: 'Projects', exact: true }).hover();
  await chatbot.click();
  await expect(page).toHaveURL(/chatbot\.html/);
});

for (const file of pages.filter((name) => name !== 'home-design.html')) {
  test(`${file} explains the four steps of the work and its limits`, async ({ page }) => {
    await page.goto(file);
    const how = page.getByRole('region', { name: 'How I did it' });
    await expect(how.getByRole('heading', { level: 3 })).toHaveCount(4);
    await expect(how.getByText('Limits.')).toBeVisible();
  });
}

test('the home design page shows one view at a time', async ({ page }) => {
  await page.goto('home-design.html');
  const views = page.locator('.views img');
  await expect(views.filter({ visible: true })).toHaveCount(1);
  await page.getByRole('button', { name: 'Inside, at night' }).click();
  await expect(page.getByRole('img', { name: /lamps on at night/ })).toBeVisible();
  await expect(views.filter({ visible: true })).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'How it works' }).getByRole('heading', { level: 3 })).toHaveCount(4);
});

test('the home design page has a link to every chapter, and every picture loads', async ({ page }) => {
  await page.goto('home-design.html');
  const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link');
  await expect(links).toHaveCount(4);
  for (const link of await links.all()) await expect(page.locator((await link.getAttribute('href'))!)).toBeVisible();
  for (const image of await page.locator('main img').all()) {
    if (!(await image.isVisible())) continue;
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
});

test('the 3D home is downloaded only when asked, and can be turned', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (request) => loaded.push(request.url()));
  await page.goto('home-design.html');
  expect(loaded.filter((url) => url.includes('/3d/'))).toEqual([]);
  await page.getByRole('button', { name: 'Open the 3D home' }).click();
  const model = page.getByRole('img', { name: /The example home in 3D/ });
  await expect(model).toBeVisible({ timeout: 20000 });
  const before = await model.screenshot();
  await page.getByRole('button', { name: 'Top view' }).click();
  expect((await model.screenshot()).equals(before)).toBe(false);
});

for (const file of pages) {
  test(`${file} leaves no empty column on wide screens`, async ({ page }) => {
    test.skip(test.info().project.name !== 'computer', 'The width is set by the test');
    await page.goto(file);
    for (const width of [1280, 1470, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      const used = await page.evaluate(() => {
        const right = document.querySelector('.project > .story')!.getBoundingClientRect().right;
        return document.documentElement.clientWidth - right;
      });
      expect(Math.abs(used)).toBeLessThanOrEqual(1);
    }
  });
}
