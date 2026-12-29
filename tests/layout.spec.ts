import { test, expect } from '@playwright/test';

// 320 is the smallest phone; 699 and 700 are the two sides of the layout change.
for (const width of [320, 360, 390, 430, 699, 700, 768, 1024, 1280, 1920]) {
  test(`nothing is wider than the screen at ${width} pixels`, async ({ page }) => {
    test.skip(test.info().project.name !== 'computer', 'The width is set by the test');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const tooWide = await page.locator('body *').evaluateAll((elements) =>
      elements
        .filter((element) => !element.closest('svg') && !element.matches('.skip'))
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return box.right > innerWidth + 1 || box.left < -1;
        })
        .map((element) => `${element.tagName} ${element.textContent?.trim().slice(0, 40)}`),
    );
    expect(tooWide).toEqual([]);
  });
}

test('the first screen shows name, role and buttons', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Tommaso Perilli' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText('Senior Software Quality Engineer', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'See my projects' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('link', { name: 'Download my CV (PDF)' }).first()).toBeInViewport({ ratio: 1 });
});

test('the name does not touch the dots', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const overlaps = await page.evaluate(() => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('h1')!);
    const lines = [...range.getClientRects()].filter((line) => line.width > 0);
    return [...document.querySelectorAll('.hero .dome circle')].filter((dot) => {
      const d = dot.getBoundingClientRect();
      return lines.some((l) => d.right > l.left && d.left < l.right && d.bottom > l.top && d.top < l.bottom);
    }).length;
  });
  expect(overlaps).toBe(0);
});

test('text is large enough to read', async ({ page }) => {
  await page.goto('/');
  const small = await page.locator('p, dt, dd, li, a, h1, h2, h3').evaluateAll((elements) =>
    elements.filter((element) => parseFloat(getComputedStyle(element).fontSize) < 15).map((element) => element.textContent),
  );
  expect(small).toEqual([]);
});

test('buttons and menu are easy to tap', async ({ page }) => {
  await page.goto('/');
  for (const link of await page.locator('nav a, .button, .more, .links a, .lab button, .steps button, .tabs button, .try button').all()) {
    if (!(await link.isVisible())) continue;
    const box = await link.boundingBox();
    expect.soft(box!.height, await link.innerText()).toBeGreaterThanOrEqual(44);
  }
});
