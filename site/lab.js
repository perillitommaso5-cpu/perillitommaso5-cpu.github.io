// Small live checks of this page. The full test suite is in the tests folder.
const lab = document.querySelector('.lab');
const list = lab.querySelector('.checks');
const summary = lab.querySelector('.summary');
const runButton = lab.querySelector('[data-run]');
const resetButton = lab.querySelector('[data-reset]');
const choices = [...lab.querySelectorAll('[data-bug]')];
const explain = lab.querySelector('.explain');
const view = (name) => lab.querySelector(`[data-view="${name}"]`);

const all = (selector) => [...document.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = () => new Promise((done) => setTimeout(done, calm ? 0 : 350));

const checks = [
  ['Every link inside the page has a target', () => {
    const broken = all('a[href^="#"]').filter((link) => !document.getElementById(link.getAttribute('href').slice(1))).length;
    return [broken === 0, broken ? `${broken} broken` : 'all found'];
  }],
  ['The CV can be downloaded', async () => {
    const url = document.querySelector('a[download], a[href$=".pdf"]').getAttribute('href');
    const found = await fetch(url, { method: 'HEAD' }).then((answer) => answer.ok, () => false);
    return [found, found ? 'file found' : 'file missing'];
  }],
  ['Menu and buttons are big enough to tap', () => {
    const small = all('.menu a, .hero .button').filter((link) => link.getBoundingClientRect().height < 44).length;
    return [small === 0, small ? `${small} too small` : 'all 44 pixels or more'];
  }],
  ['Nothing is wider than your screen', () => {
    const extra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    return [extra <= 0, extra > 0 ? `${extra} pixels too wide` : `${document.documentElement.clientWidth} pixels`];
  }],
  ['Every meaningful drawing has a text description', () => {
    const missing = all('svg:not([aria-hidden="true"])').filter((drawing) => !drawing.getAttribute('aria-label')).length;
    return [missing === 0, missing ? `${missing} without` : 'all described'];
  }],
  ['There is no phone number on the page', () => {
    const found = /(\+|00)39[\s.-]?\d|\b3\d{2}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/.test(document.body.textContent);
    return [!found, found ? 'found one' : 'none'];
  }],
];

// Each bug changes the real page, shows the change and returns the way to undo it.
const bugs = {
  wide: {
    text: 'I made the bottom of this page wider than your screen. A visitor on a phone would have to scroll sideways to read it.',
    apply() {
      const footer = document.querySelector('footer');
      footer.style.width = 'calc(100% + 120px)';
      view('wide').classList.add('broken');
      return () => { footer.style.width = ''; view('wide').classList.remove('broken'); };
    },
  },
  link: {
    text: 'I added a typo to the address of the “Projects” link. A visitor would click it and nothing would happen.',
    apply() {
      const link = document.querySelector('.menu a');
      const target = link.getAttribute('href');
      link.setAttribute('href', '#projcts');
      view('link').classList.add('broken');
      view('link').querySelector('code').textContent = '#projcts';
      return () => { link.setAttribute('href', target); view('link').classList.remove('broken'); view('link').querySelector('code').textContent = target; };
    },
  },
  cv: {
    text: 'I changed the CV button so it points to a file that does not exist. A recruiter would get an error.',
    apply() {
      const links = all('a[href$=".pdf"]');
      const file = links[0].getAttribute('href');
      const show = (name) => { view('cv').querySelector('code').textContent = name; };
      links.forEach((link) => link.setAttribute('href', 'cv/missing.pdf'));
      view('cv').classList.add('broken');
      show('cv/missing.pdf');
      return () => { links.forEach((link) => link.setAttribute('href', file)); view('cv').classList.remove('broken'); show(file); };
    },
  },
};
const healthy = {
  wide: 'This is a small drawing of the page on a phone. Everything fits inside the screen.',
  link: 'This is the menu at the top of the page. Each word takes you to a section.',
  cv: 'This is the button that downloads my CV.',
};
let undo = null;

function show(name) {
  lab.querySelectorAll('.view').forEach((panel) => { panel.hidden = panel.dataset.view !== name; });
  choices.forEach((button) => button.setAttribute('aria-pressed', String(Boolean(undo) && button.dataset.bug === name)));
}
function fix() {
  undo?.();
  undo = null;
}

view('link').querySelector('code').textContent = document.querySelector('.menu a').getAttribute('href');
view('cv').querySelector('code').textContent = document.querySelector('a[href$=".pdf"]').getAttribute('href');
explain.textContent = healthy.wide;

const rows = checks.map(([name]) => {
  const row = document.createElement('li');
  row.innerHTML = '<span class="name"></span><span class="result">Not run</span>';
  row.firstChild.textContent = name;
  list.append(row);
  return row;
});

async function run() {
  [runButton, resetButton, ...choices].forEach((button) => { button.disabled = true; });
  summary.textContent = 'Running…';
  rows.forEach((row) => { row.className = ''; row.lastChild.textContent = 'Waiting'; });
  let passed = 0;
  for (const [index, [, check]] of checks.entries()) {
    rows[index].className = 'running';
    rows[index].lastChild.textContent = 'Running';
    await wait();
    const [ok, detail] = await check();
    passed += ok;
    rows[index].className = ok ? 'pass' : 'fail';
    rows[index].lastChild.textContent = `${ok ? 'Passed' : 'Failed'}: ${detail}`;
  }
  const failed = checks.length - passed;
  summary.textContent = failed ? `Release blocked: ${passed} passed, ${failed} failed.` : `Ready to publish: all ${passed} checks passed.`;
  summary.classList.toggle('blocked', failed > 0);
  [runButton, ...choices].forEach((button) => { button.disabled = false; });
  resetButton.disabled = !undo;
}

runButton.addEventListener('click', run);
choices.forEach((button) => button.addEventListener('click', () => {
  const name = button.dataset.bug;
  fix();
  undo = bugs[name].apply();
  explain.textContent = bugs[name].text;
  show(name);
  run();
}));
resetButton.addEventListener('click', () => {
  fix();
  const name = lab.querySelector('.view:not([hidden])').dataset.view;
  explain.textContent = healthy[name];
  show(name);
  run();
});
lab.hidden = false;

// Escape closes the list of projects in the menu.
const drop = document.querySelector('.drop');
drop.addEventListener('keydown', (event) => { if (event.key === 'Escape') drop.classList.add('closed'); });
['mouseleave', 'focusout'].forEach((type) => drop.addEventListener(type, () => drop.classList.remove('closed')));
