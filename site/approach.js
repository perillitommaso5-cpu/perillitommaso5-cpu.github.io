// A small simulation of a Playwright test on a made-up shop. Nothing is sent anywhere.
const sim = document.querySelector('.sim');
const find = (selector) => sim.querySelector(selector);
const say = find('.say');
const lines = [...sim.querySelectorAll('.code li')];
const codes = lines.map((line) => line.firstElementChild);
const original = codes.map((code) => code.textContent);
const log = find('.log');
const app = find('.app');
const field = (name) => app.querySelector(`[data-field="${name}"]`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (ms = 450) => new Promise((done) => setTimeout(done, calm ? 0 : ms));

const causes = {
  bug: 'A defect in the app: the code is accepted, but the discount is not applied. The fix belongs in the app.',
  test: 'An error in the test: the button is called “Place order”, not “Buy now”. The fix belongs in the test.',
  data: 'A data problem: the test uses a discount code that has expired. The fix belongs in the data.',
  env: 'An environment problem: the shop answers after 2.5 seconds and the test waits 1.5. Check the server before you blame the app.',
};
let broken = 0;
let cause = null;

function write(text, className = '') {
  const item = document.createElement('li');
  item.textContent = text;
  item.className = className;
  log.append(item);
}

function reset() {
  log.textContent = '';
  lines.forEach((line, i) => { line.className = ''; codes[i].textContent = original[i]; });
  field('qty').textContent = '1';
  field('code').textContent = '';
  field('confirm').textContent = '';
  app.querySelector('.active')?.classList.remove('active');
  ['.diagnosis', '.runs', '.evidence'].forEach((part) => { find(part).hidden = true; });
  find('.answer').textContent = '';
  sim.querySelectorAll('[data-cause]').forEach((button) => button.removeAttribute('aria-pressed'));
}

function focus(element) {
  app.querySelector('.active')?.classList.remove('active');
  element.classList.add('active');
}

// Runs the six lines of the test. "weak" stops before the check of the total.
async function run({ problem, weak = false, leak = false } = {}) {
  lines.forEach((line) => { line.className = ''; });
  field('qty').textContent = '1';
  field('code').textContent = '';
  field('confirm').textContent = '';
  if (problem === 'test') codes[3].textContent = original[3].replace('Place order', 'Buy now');
  if (problem === 'data') codes[2].textContent = original[2].replace('COFFEE10', 'SPRING10');
  let total = '€20.00';
  const steps = [
    () => true,
    () => { focus(field('qty')); field('qty').textContent = '2'; return true; },
    () => { focus(field('code')); field('code').textContent = problem === 'data' ? 'SPRING10' : 'COFFEE10'; return true; },
    async () => {
      if (problem === 'test') return 'No button with the name "Buy now"';
      focus(app.querySelector('.order'));
      total = problem === 'bug' || problem === 'data' ? '€20.00' : '€18.00';
      field('confirm').textContent = 'Processing…';
      await pause(600);
      write(`POST /orders  customer: Test User  authorization: Bearer ${leak ? 'FAKE-TOKEN-123456' : '••••••'}`);
      if (problem !== 'env') field('confirm').textContent = problem === 'data' ? `Code expired. Order confirmed. Total: ${total}` : `Order confirmed. Total: ${total}`;
      return true;
    },
    () => { focus(field('confirm')); return problem !== 'env' || 'Timeout 1500 ms: "Order confirmed" not found'; },
    () => total === '€18.00' || `Expected "€18.00", received "${total}"`,
  ];
  for (let i = 0; i < (weak ? 5 : 6); i += 1) {
    lines[i].className = 'now';
    await pause();
    const outcome = await steps[i]();
    lines[i].className = outcome === true ? 'pass' : 'fail';
    if (outcome !== true) {
      write(`✗ line ${i + 1}: ${outcome}`, 'fail');
      return false;
    }
  }
  if (leak) {
    write('✗ scan: a token is written in the log', 'fail');
    return false;
  }
  write(weak ? '✓ passed (the total is not checked)' : '✓ passed · scan: no token or password in the log', 'pass');
  return true;
}

function evidence(claim) {
  const shot = app.cloneNode(true);
  shot.querySelector('.active')?.classList.remove('active');
  shot.querySelectorAll('[data-field]').forEach((element) => element.removeAttribute('data-field'));
  find('.shot').replaceChildren(shot);
  find('.claim').textContent = claim;
  find('.evidence').hidden = false;
}

async function series(name, passes) {
  const delays = [120, 340, 180, 420, 150, 290, 390, 200, 460, 130];
  const list = find(`[data-series="${name}"]`);
  list.textContent = '';
  list.nextElementSibling.textContent = '';
  for (const delay of delays) {
    await pause(delay / 2);
    const item = document.createElement('li');
    const ok = passes(delay);
    item.className = ok ? 'pass' : 'fail';
    item.textContent = `${ok ? '✓' : '✗'} ${delay}`;
    list.append(item);
  }
  list.nextElementSibling.textContent = name === 'fixed'
    ? '6 of 10 passed. The app is fine: the test is flaky.'
    : '10 of 10 passed. The test is stable.';
}

const actions = {
  async run() {
    say.textContent = 'The test is running.';
    await run();
    say.textContent = 'Passed. A green result alone is not enough: now try to break it.';
    evidence('The report says the total is €18.00, and the screenshot shows it.');
  },
  async break() {
    cause = Object.keys(causes)[broken % 4];
    broken += 1;
    say.textContent = 'Something is broken. Watch where the test stops.';
    await run({ problem: cause });
    say.textContent = 'The test failed. Read the log and the screen, then choose the cause.';
    evidence('This is the screen when the test stopped.');
    find('.diagnosis').hidden = false;
  },
  async mutation() {
    say.textContent = 'I simulate a bug: the discount is not applied. First, a weak test.';
    await run({ problem: 'bug', weak: true });
    say.textContent = 'The weak test stays green: it would not find the bug. Now the test that checks the total.';
    await pause(2500);
    await run({ problem: 'bug' });
    say.textContent = 'This test goes red, so it is useful. The weak one is not.';
    evidence('The order is confirmed, but the total is wrong.');
  },
  async repeat() {
    say.textContent = 'The same test, 10 times. The shop answers in 120 to 460 ms.';
    find('.runs').hidden = false;
    await series('fixed', (delay) => delay <= 300);
    await series('smart', () => true);
    say.textContent = 'A test must pass several times in a row before I trust it.';
  },
  async leak() {
    say.textContent = 'This time a token ends up in the log.';
    await run({ leak: true });
    say.textContent = 'The order works, but the run fails: no tokens or passwords in files or logs.';
  },
};

const starters = [...sim.querySelectorAll('[data-act]')];
starters.forEach((button) => button.addEventListener('click', async () => {
  reset();
  starters.forEach((other) => { other.disabled = true; other.setAttribute('aria-pressed', String(other === button)); });
  await actions[button.dataset.act]();
  starters.forEach((other) => { other.disabled = false; });
}));

sim.querySelectorAll('[data-cause]').forEach((button) => button.addEventListener('click', () => {
  sim.querySelectorAll('[data-cause]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
  find('.answer').textContent = button.dataset.cause === cause ? causes[cause] : 'Not this one. Look at the log again.';
}));

// The six steps light up one after the other: on request, and once when they come into view.
const follow = document.querySelector('.follow');
const path = document.querySelector('.path');
const stations = [...path.children];

async function walk() {
  follow.disabled = true;
  stations.forEach((station) => { station.className = ''; });
  for (const station of stations) {
    station.className = 'now';
    await pause(1100);
    station.className = 'done';
  }
  follow.disabled = false;
}

follow.addEventListener('click', walk);
if (!calm) {
  new IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    walk();
  }, { threshold: 0.4 }).observe(path);
}
