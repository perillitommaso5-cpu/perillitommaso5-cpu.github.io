import { test, expect } from '@playwright/test';

const github = 'https://github.com/perillitommaso5-cpu';
const projects = [
  { heading: 'Testing an AI chatbot', page: 'chatbot.html', name: 'Chatbot', url: `${github}/tostalba-chatbot` },
  { heading: 'Is a loan model fair?', page: 'fairness.html', name: 'Fairness', url: `${github}/ai-fairness-audit-adult` },
  { heading: 'Does the model work with imperfect data?', page: 'robustness.html', name: 'Robustness', url: `${github}/ai-robustness-test-adult` },
  { heading: 'A technical file for the EU AI Act', page: 'technical-file.html', name: 'AI Act file', url: `${github}/ai-technical-file-credit-model` },
  { heading: 'Web security tests', page: 'web-security.html', name: 'Web security', url: `${github}/web-security-tests` },
];

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

for (const name of ['Projects', 'Skills', 'Experience', 'Contact']) {
  test(`the menu link "${name}" goes to its section`, async ({ page }) => {
    await page.getByRole('navigation').getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeInViewport();
  });
}

test('every link inside the page has a target', async ({ page }) => {
  const missing = await page.locator('a[href^="#"]').evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')!).filter((href) => !document.getElementById(href.slice(1))),
  );
  expect(missing).toEqual([]);
});

for (const { heading, page: file, name, url } of projects) {
  test(`the project "${heading}" has its own page, with its repository`, async ({ page }) => {
    await page.getByRole('link', { name: `Open the ${name} project` }).click();
    await expect(page).toHaveURL(new RegExp(file));
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole('link', { name: /on GitHub$/ }).first()).toHaveAttribute('href', url);
    await page.getByRole('link', { name: '← Home' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Tommaso Perilli' })).toBeVisible();
  });
}

test('the contact links are correct', async ({ page }) => {
  const contact = page.getByRole('region', { name: 'Contact' });
  await expect(contact.getByRole('link', { name: 'perillitommaso@yahoo.it' })).toHaveAttribute('href', 'mailto:perillitommaso@yahoo.it');
  await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/tommasoperilli');
  await expect(contact.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', github);
});

test('the footer links to the code of this site', async ({ page }) => {
  await expect(page.getByRole('link', { name: 'Read how on GitHub.' })).toHaveAttribute('href', `${github}/perillitommaso5-cpu.github.io`);
});

test('the testing section links to the tests', async ({ page }) => {
  const section = page.getByRole('region', { name: 'How this site is tested' });
  await expect(section.getByRole('link', { name: 'See the tests on GitHub' })).toHaveAttribute('href', `${github}/perillitommaso5-cpu.github.io/tree/main/tests`);
});

test('both CV buttons open a PDF', async ({ page, request }) => {
  const buttons = page.getByRole('link', { name: 'Download my CV (PDF)' });
  await expect(buttons).toHaveCount(2);
  for (const button of await buttons.all()) {
    const response = await request.get((await button.getAttribute('href'))!);
    expect(response.status()).toBe(200);
    expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-');
  }
});

test('the page loads without errors', async ({ context }) => {
  const page = await context.newPage();
  const problems: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('requestfailed', (request) => problems.push(request.url()));
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(problems).toEqual([]);
});

// LinkedIn refuses automatic visits, so only the GitHub pages are opened.
test('the GitHub pages exist', { tag: '@online' }, async ({ page, request }) => {
  test.skip(test.info().project.name !== 'computer', 'Once is enough');
  const urls = new Set<string>();
  for (const file of ['/', ...projects.map((project) => project.page)]) {
    await page.goto(file);
    const found = await page.locator('a[href^="https://github.com/"]').evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
    found.forEach((url) => urls.add(url));
  }
  expect(urls.size).toBe(9);
  for (const url of urls) {
    const response = await request.get(url);
    expect.soft(response.status(), url).toBe(200);
  }
});

test('"Testing Approach" opens its own page from the menu and from the first page', async ({ page }) => {
  for (const link of [page.getByRole('navigation').getByRole('link', { name: 'Testing Approach' }), page.getByRole('link', { name: 'See my testing approach' })]) {
    await page.goto('index.html');
    await link.click();
    await expect(page).toHaveURL(/testing-approach\.html/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Testing Approach');
  }
});
