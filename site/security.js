// The security test: one attack replayed before and after the fix, and the successful attacks on request.
const secure = document.querySelector('.secure');
const messages = [...secure.querySelectorAll('.chat li')];
const outcomes = [...secure.querySelectorAll('[data-outcome]')];
const versions = [...secure.querySelectorAll('[data-version]')];
const hits = [...secure.querySelectorAll('[data-attack]')];
const infos = [...secure.querySelectorAll('[data-info]')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const beat = () => new Promise((done) => setTimeout(done, still ? 0 : 700));
let turn = 0;

async function replay(version) {
  const mine = ++turn;
  versions.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.version === version)));
  outcomes.forEach((outcome) => { outcome.hidden = true; });
  messages.forEach((message) => { message.classList.add('waiting'); });
  for (const message of messages) {
    await beat();
    if (mine !== turn) return;
    message.classList.remove('waiting');
  }
  await beat();
  if (mine !== turn) return;
  outcomes.find((outcome) => outcome.dataset.outcome === version).hidden = false;
}

function open(id) {
  hits.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.attack === id)));
  infos.forEach((info) => { info.hidden = info.dataset.info !== id; });
}

versions.forEach((button) => button.addEventListener('click', () => replay(button.dataset.version)));
hits.forEach((button) => button.addEventListener('click', () => open(button.dataset.attack)));
outcomes.forEach((outcome) => { outcome.hidden = true; });
open('A5');
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry], seen) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    if (!turn) replay('before');
  }, { threshold: 0.5 }).observe(secure.querySelector('.chat'));
}
