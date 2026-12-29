// The three views of the home. Without JavaScript all of them are visible.
document.querySelectorAll('[data-gallery]').forEach((gallery) => {
  const buttons = [...gallery.querySelectorAll('[data-show]')];
  const views = [...gallery.querySelectorAll('[data-view]')];
  const show = (name) => {
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.show === name)));
    views.forEach((view) => { view.hidden = view.dataset.view !== name; });
  };
  buttons.forEach((button) => button.addEventListener('click', () => show(button.dataset.show)));
  gallery.querySelector('.choice-row').hidden = false;
  show('house');
});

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

// The home in 3D: nothing heavy is downloaded until the visitor asks for it.
document.querySelectorAll('[data-model]').forEach((block) => {
  const open = block.querySelector('[data-open]');
  const controls = block.querySelector('.model-controls');
  const status = block.querySelector('[role="status"]');
  open.hidden = false;
  open.addEventListener('click', async () => {
    open.disabled = true;
    status.textContent = 'Loading the home…';
    try {
      const { show } = await import('./3d/viewer.js');
      const view = await show(block.querySelector('.stage3d'));
      controls.querySelectorAll('[data-move]').forEach((button) => button.addEventListener('click', () => view[button.dataset.move]()));
      controls.hidden = false;
      open.hidden = true;
      status.textContent = 'Drag to turn the home. Pinch or scroll to zoom.';
    } catch {
      open.disabled = false;
      status.textContent = 'This browser could not show the 3D model. The pictures below show the same home.';
    }
  });
});
