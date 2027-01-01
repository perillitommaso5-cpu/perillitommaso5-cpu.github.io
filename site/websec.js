// The web security page: one case played on request, and what each test expects.
const secure = document.querySelector('.secure');
const answers = [...secure.querySelectorAll('.outcome')];
const send = secure.querySelector('.send');
const tests = [...secure.querySelectorAll('[data-attack]')];
const infos = [...secure.querySelectorAll('[data-info]')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const beat = () => new Promise((done) => setTimeout(done, still ? 0 : 900));

send.addEventListener('click', async () => {
  send.disabled = true;
  answers.forEach((answer) => { answer.hidden = true; });
  for (const answer of answers) {
    await beat();
    answer.hidden = false;
  }
  send.disabled = false;
});

function open(id) {
  tests.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.attack === id)));
  infos.forEach((info) => { info.hidden = info.dataset.info !== id; });
}

tests.forEach((button) => button.addEventListener('click', () => {
  open(button.dataset.attack);
  // On a phone the detail is under the squares: bring it into view.
  secure.querySelector('.info').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
}));
answers.forEach((answer) => { answer.hidden = true; });
open('A1');
