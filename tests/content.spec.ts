import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

// Compared as true or false, so a report never prints a number.
const phoneNumber = /(\+|00)39[\s.-]?\d|\b3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/;

async function readCv(file: string): Promise<string> {
  const data = new Uint8Array(await readFile(`site/cv/${file}`));
  const pdf = await getDocument({ data, verbosity: 0 }).promise;
  let text = '';
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    text += items.map((item) => ('str' in item ? item.str : '')).join('') + '\n';
  }
  return text;
}

test('the arch shows the real results: 500 answers, 39 failed', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero .ray')).toHaveCount(100);
  await expect(page.locator('.hero .dome circle')).toHaveCount(500);
  await expect(page.locator('.hero .dome circle.x')).toHaveCount(39);
});

test('the drawings match the numbers in the text', async ({ page }) => {
  await page.goto('/');
  const share = (path: string) =>
    page.locator('#fairness').evaluate((project, selector) => {
      const track = project.querySelector<SVGPathElement>(selector[0]!)!;
      const value = project.querySelector<SVGPathElement>(selector[1]!)!;
      return (value.getTotalLength() / track.getTotalLength()) * 100;
    }, path.split('|'));
  expect(await share('.track|.light')).toBeCloseTo(60.9, 0);
  expect(await share('.track ~ .track|.brass')).toBeCloseTo(54.2, 0);
  await expect(page.locator('#technical-file g[stroke] circle')).toHaveCount(28);
  await expect(page.locator('#technical-file .accent circle')).toHaveCount(14);
});

test('the page has no phone number', async ({ page }) => {
  await page.goto('/');
  expect(phoneNumber.test(await page.content())).toBe(false);
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
});

for (const file of ['tommaso-perilli-cv.pdf', 'tommaso-perilli-cv-it.pdf']) {
  test(`${file} is readable and has no phone number`, async () => {
    const cv = await readCv(file);
    expect(cv).toContain('Tommaso Perilli');
    expect(cv).toContain('perillitommaso@yahoo.it');
    expect(cv).toContain('perillitommaso5-cpu.github.io');
    expect(phoneNumber.test(cv)).toBe(false);
  });
}

test('the page has a title and a description for search engines', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Tommaso Perilli – Senior Software Quality Engineer');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Playwright, TypeScript, AI testing and security testing/);
});
