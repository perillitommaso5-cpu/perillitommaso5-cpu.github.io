# My portfolio site

This is the code of my personal site: https://perillitommaso5-cpu.github.io

The first page has my skills, experience and CV. Each of my seven projects has its own page. I am Tommaso Perilli, a QA engineer in Bari, Italy.

## How it is made

- Plain HTML and CSS, with no framework, so the page is light and fast.
- A few small scripts add the live checks, the chatbot results you can explore, the drawings that appear on scroll and the date of the last test run. The page works without them.
- The fonts are in this repository. The page does not load anything from other sites.
- The arch around my name shows real test results from [my chatbot project](https://github.com/perillitommaso5-cpu/tostalba-chatbot). Each ray is one question, asked 5 times. The 39 gold dots are the failed answers, out of 500.

## Tests

The tests use Playwright and TypeScript. They run on Chrome for desktop, on a simulated Android phone, and on a simulated iPhone with WebKit, the engine of Safari.

| File | What it checks |
| --- | --- |
| `links.spec.ts` | The menu, the project links, the contact links and the CV download work |
| `layout.spec.ts` | Nothing is wider than the screen from 320 to 1920 pixels, and buttons are easy to tap |
| `accessibility.spec.ts` | No problems found by axe, correct headings, keyboard use, reduced motion |
| `lab.spec.ts` | The live checks on the page pass, and they fail when a bug is added |
| `explore.spec.ts` | The explorable arch matches the real numbers, and motion respects your settings |
| `projects.spec.ts` | The project menu works and each interactive part shows the right numbers |
| `content.spec.ts` | The drawings match the real numbers, and there is no phone number in the page or in the CV |

GitHub Actions runs the tests on every change. If a test fails, the new version is not published.

One example: a test found that the main buttons were cut off on laptops with a low screen. The layout now follows the height of the screen.

### Limits

- Automatic accessibility checks find only part of the possible problems.
- The phones are simulated, not real devices.
- LinkedIn refuses automatic visits, so the tests check only the address of that link.

## How I used AI

I built this site with Claude, an AI assistant by Anthropic.

- **What Claude did:** it wrote the first version of the texts, the design, the code, the tests and this README.
- **What I did:** I set the goal and the rules, provided my CV and my projects, chose the colours, asked for changes, and approved the texts and the design before the next step.
- **How the facts were checked:** the information comes from my CV and from the README files of my projects. One rule was not to invent numbers, results or skills.
- **How the tests were checked:** six errors were added on purpose to copies of the site, such as a wrong link and a fake phone number. The tests found all six.

## Run it on your computer

You need Node.js 22 or later.

```bash
npm ci
npx playwright install chromium webkit
npm test
```

To open the site, run `npm start` and go to http://localhost:4173.

## Fonts

[Newsreader](site/fonts/newsreader-OFL.txt) and [Figtree](site/fonts/figtree-OFL.txt), both under the SIL Open Font License.
