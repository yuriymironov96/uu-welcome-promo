const prompts = {
  study: {
    before: 'Поясни мені фізику.',
    after: 'Поясни закон Ома учню 9 класу на прикладі води в трубах. Додай одну просту задачу. Відповідь поки не показуй.',
  },
  idea: {
    before: 'Придумай щось цікаве.',
    after: 'Запропонуй 3 ідеї шкільного проєкту про екологію. У нас команда з 3 людей, тиждень часу та смартфон. Для кожної ідеї напиши перший крок.',
  },
  code: {
    before: 'Навчи мене програмувати.',
    after: 'Я ніколи не програмував. Покажи коротку програму на Python, яка запитує моє ім’я та вітається. Поясни кожен рядок простими словами.',
  },
};

const controls = document.querySelector('[data-prompt-controls]');
const before = document.querySelector('#prompt-before');
const after = document.querySelector('#prompt-after');

if (controls && before && after) {
  controls.hidden = false;
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-prompt]');
    const prompt = button && prompts[button.dataset.prompt];
    if (!prompt) return;

    controls.querySelectorAll('button').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    before.textContent = prompt.before;
    after.textContent = prompt.after;
  });
}
