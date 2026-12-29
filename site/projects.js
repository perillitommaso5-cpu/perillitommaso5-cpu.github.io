// One project at a time, chosen from a menu. Without JavaScript all four are shown.
const projects = [...document.querySelectorAll('#projects .project')];
const tabs = document.createElement('div');
tabs.className = 'tabs';
tabs.setAttribute('role', 'tablist');
tabs.setAttribute('aria-label', 'Project');

const buttons = projects.map((project) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.id = `tab-${project.id}`;
  button.textContent = project.dataset.tab;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', project.id);
  project.setAttribute('role', 'tabpanel');
  project.setAttribute('aria-labelledby', button.id);
  tabs.append(button);
  return button;
});

function open(index) {
  projects.forEach((project, i) => { project.hidden = i !== index; });
  buttons.forEach((button, i) => {
    button.setAttribute('aria-selected', String(i === index));
    button.tabIndex = i === index ? 0 : -1;
  });
}

buttons.forEach((button, index) => button.addEventListener('click', () => open(index)));
tabs.addEventListener('keydown', (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  const next = (buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length;
  open(next);
  buttons[next].focus();
});

function fromAddress() {
  const index = projects.findIndex((project) => `#${project.id}` === location.hash);
  if (index < 0) return false;
  open(index);
  projects[index].scrollIntoView();
  return true;
}
document.querySelector('.projects-head').append(tabs);
if (!fromAddress()) open(0);
addEventListener('hashchange', fromAddress);
// A link to the project already in the address would not fire hashchange.
document.querySelectorAll('.caption a').forEach((link) => link.addEventListener('click', () => open(0)));

// The thing to try in each project.
document.querySelectorAll('[data-try]').forEach((block) => {
  const big = block.querySelector('.big-number');
  const detail = block.querySelector('.detail');
  const choices = [...block.querySelectorAll('[data-text]')];
  const people = block.querySelector('.people');
  if (people) people.append(...Array.from({ length: 100 }, () => document.createElement('i')));

  const choose = (chosen) => {
    choices.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === chosen)));
    big.textContent = chosen.dataset.big;
    big.className = `big-number ${chosen.dataset.verdict}`;
    detail.textContent = chosen.dataset.text;
    people?.querySelectorAll('i').forEach((dot, i) => dot.classList.toggle('found', i < Number(chosen.dataset.lit)));
  };
  choices.forEach((choice) => choice.addEventListener('click', () => choose(choice)));
  if (choices.length) choose(choices[0]);

  block.querySelector('[data-sign]')?.addEventListener('click', () => {
    block.classList.add('tried');
    big.textContent = 'Cannot be signed';
    big.className = 'big-number bad';
    detail.textContent = 'Of 13 acceptance criteria defined before testing, 4 passed, 8 failed and 1 passed only in part.';
  });
  block.hidden = false;
});
