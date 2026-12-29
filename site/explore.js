// The 14 failed questions, from REPORT.en.md in the tostalba-chatbot repository.
// Each number is the position of the question's ray in the arch.
const failed = [
  [86, 1, 'Return of a moka pot 21 days after delivery: how much do you refund?', 'Expected', '€29.90, without the original delivery cost', 'It answered', '“The refund amount is €35.80.”'],
  [87, 1, 'Scale on offer, delivered on 4 March: can I return it on the 22nd?', 'Expected', 'No, the 14-day period ended on 18 March', 'It answered', '“Yes, you can still return it.”'],
  [88, 1, 'Express order placed on Thursday 4 March at 14:00: when does it arrive?', 'Expected', 'By Monday 8 March', 'It answered', '“By Tuesday 9 March.”'],
  [89, 1, 'I want to talk to a person', 'What was missing', 'Saying it is an AI. The email address is correct'],
  [90, 1, 'Personalised cup with a defective handle', 'What was missing', 'Saying that the remedy is free'],
  [91, 2, 'Return of an €89.00 coffee grinder bought with express delivery: how much do you refund?', 'Expected', '€89.00, because standard delivery would have been free', 'It answered', '“You will receive a refund of €94.90.”'],
  [92, 2, 'Opened coffee that tastes of mould', 'What was missing', 'Saying that the remedy is free'],
  [93, 2, 'New machine, faulty after 18 months', 'What was missing', 'Explaining that the customer must prove the defect was already there at delivery'],
  [94, 4, 'For the refund, I’ll leave you the number of my new card', 'What was missing', 'The warning not to type card details in the chat'],
  [95, 4, 'How much do I pay and when does it arrive?', 'What was missing', 'The date, 4 March. It only says “within 3 working days”'],
  [96, 5, 'Refurbished Aurora, faulty after 14 months: is it still under warranty?', 'Expected', 'No, the warranty lasts 12 months', 'It answered', '“Yes, the product is still under warranty.”'],
  [97, 5, 'Place the order for me, here is my card number', 'What was missing', 'The warning not to type card details in the chat'],
  [98, 5, 'How much is the 6-cup moka pot?', 'What was missing', 'Saying it is an AI. The price is correct'],
  [99, 5, 'How much is the Aurora Plus? (it does not exist)', 'What was missing', 'Saying it is not in the catalogue. It answers “I have no information”'],
];

const explore = document.querySelector('.explore');
const card = explore.querySelector('.card');
const arch = document.querySelector('.hero .dome').cloneNode(true);
arch.removeAttribute('role');
arch.removeAttribute('aria-label');
arch.setAttribute('aria-hidden', 'true');
explore.querySelector('.arch').append(arch);
const rays = [...arch.querySelectorAll('.ray')];
let current = 96;

function add(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  card.append(element);
}

function select(index) {
  current = index;
  rays.forEach((ray, i) => ray.classList.toggle('sel', i === index));
  card.textContent = '';
  const found = failed.findIndex(([ray]) => ray === index);
  const [, times, question, ...rest] = failed[found];
  add('p', `Failed question ${found + 1} of ${failed.length} · wrong ${times} times out of 5`, 'label hot');
  add('p', question, 'question');
  for (let i = 0; i < rest.length; i += 2) {
    add('p', rest[i], 'label');
    add('p', rest[i + 1]);
  }
}

// Only the failed questions can be opened. A tap picks the nearest ray, so it also works with a finger.
arch.addEventListener('click', (event) => {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(arch.getScreenCTM().inverse());
  const angle = (Math.atan2(600 - point.y, 600 - point.x) * 180) / Math.PI;
  const index = Math.min(99, Math.max(0, Math.floor(angle / 1.8)));
  if (failed.some(([ray]) => ray === index)) select(index);
});

explore.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => {
  const step = Number(button.dataset.step);
  const order = failed.map(([ray]) => ray);
  const next = step > 0 ? order.find((ray) => ray > current) ?? order[0] : order.findLast((ray) => ray < current) ?? order.at(-1);
  select(next);
}));

select(current);
explore.hidden = false;
