import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

const base = 'https://perillitommaso5-cpu.github.io/';
const pages = readdirSync('site').filter((name) => name.endsWith('.html'));
const address = (file: string) => base + (file === 'index.html' ? '' : file);

test('the sitemap lists every page, and robots.txt points to it', async ({ request }) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(listed.sort()).toEqual(pages.map(address).sort());
  expect(await (await request.get('robots.txt')).text()).toContain(`Sitemap: ${base}sitemap.xml`);
});

test('every page has its own title, description and address', async () => {
  const read = (pattern: RegExp) => pages.map((file) => readFileSync(`site/${file}`, 'utf8').match(pattern)?.[1]);
  for (const values of [read(/<title>(.+?)<\/title>/), read(/name="description" content="(.+?)"/)]) {
    expect(values.every(Boolean)).toBe(true);
    expect(new Set(values).size).toBe(pages.length);
  }
  expect(read(/rel="canonical" href="(.+?)"/)).toEqual(pages.map(address));
});

test('the data for search engines names the person, with no phone number', async ({ page }) => {
  await page.goto('index.html');
  const text = (await page.locator('script[type="application/ld+json"]').textContent())!;
  expect(JSON.parse(text).mainEntity.name).toBe('Tommaso Perilli');
  expect(text).not.toMatch(/telephone|\+39/);
});
