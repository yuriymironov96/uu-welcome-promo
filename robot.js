(() => {
  const section = document.querySelector('#robot-game');
  const board = section.querySelector('#robot-board');
  const palette = section.querySelector('#robot-commands');
  const queue = section.querySelector('#robot-program');
  const status = section.querySelector('#robot-status');
  const run = section.querySelector('#robot-run');
  const remove = section.querySelector('#robot-delete');
  const result = section.querySelector('#robot-result');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const commands = [
    { name: 'Вперед', icon: '↑' },
    { name: 'Ліворуч', icon: '↶' },
    { name: 'Праворуч', icon: '↷' },
    { name: 'Взяти', icon: '⚙' },
  ];
  const map = ['...G#', '..#..', 'S.#..'];
  const directions = ['вгору', 'праворуч', 'вниз', 'ліворуч'];
  const moves = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const cells = [];
  const program = [];
  let selected = -1;
  let running = false;
  let start;
  let x, y, facing, angle;

  const piece = document.createElement('span');
  piece.className = 'robot-piece';
  piece.textContent = '▲';
  const landmarks = [];
  map.forEach((row, rowIndex) => {
    for (const [colIndex, tile] of [...row].entries()) {
      const cell = document.createElement('div');
      cell.className = 'robot-cell';
      if (tile === 'S') start = [colIndex, rowIndex];
      if (tile === '#') cell.classList.add('robot-crate');
      if (tile === 'G') {
        cell.classList.add('robot-goal');
        cell.textContent = '⚙';
      }
      if (tile === '#' || tile === 'G') {
        landmarks.push((tile === '#' ? 'Ящик' : 'Деталь') + ' — ряд ' + (rowIndex + 1) + ', стовпець ' + (colIndex + 1));
      }
      cells.push(cell);
      board.append(cell);
    }
  });

  function cellAt(col, row) {
    return cells[row * map[0].length + col];
  }

  function positionRobot() {
    cellAt(x, y).append(piece);
    piece.style.transform = 'rotate(' + angle + 'deg)';
    board.setAttribute('aria-label', 'Поле 5 на 3. ' + landmarks.join('. ') +
      '. Робот — ряд ' + (y + 1) + ', стовпець ' + (x + 1) + ', напрям ' + directions[facing] + '.');
  }

  function restart() {
    [x, y] = start;
    facing = 1;
    angle = 90;
    board.querySelector('.robot-impact')?.classList.remove('robot-impact');
    queue.querySelector('.failed')?.classList.remove('failed');
    piece.classList.remove('robot-collision');
    positionRobot();
    result.hidden = true;
  }

  async function animateStep(previousCell, previousAngle) {
    const before = previousCell.getBoundingClientRect();
    const after = cellAt(x, y).getBoundingClientRect();
    positionRobot();
    if (reducedMotion.matches) return;

    const offset = 'translate(' + (before.left - after.left) + 'px, ' + (before.top - after.top) + 'px)';
    await piece.animate([
      { transform: offset + ' rotate(' + previousAngle + 'deg)' },
      { transform: piece.style.transform },
    ], { duration: 320, easing: 'ease-in-out' }).finished;
  }

  async function animateCollision(dx, dy, obstacle) {
    obstacle?.classList.add('robot-impact');
    piece.classList.add('robot-collision');
    if (reducedMotion.matches) return;

    const nudge = cellAt(x, y).offsetWidth * .23;
    await piece.animate([
      { translate: '0 0' },
      { translate: (dx * nudge) + 'px ' + (dy * nudge) + 'px', offset: .35 },
      { translate: (-dx * nudge / 3) + 'px ' + (-dy * nudge / 3) + 'px', offset: .65 },
      { translate: '0 0' },
    ], { duration: 420, easing: 'ease-out' }).finished;
  }

  function updateEditor() {
    run.disabled = running || !program.length;
    remove.disabled = running || selected < 0;
    for (const button of palette.children) button.disabled = running;
    [...queue.children].forEach((item, index) => {
      const button = item.firstElementChild;
      const command = commands[program[index]];
      button.textContent = (index + 1) + ' ' + command.icon;
      button.setAttribute('aria-label', 'Крок ' + (index + 1) + '. ' + command.name);
      button.setAttribute('aria-pressed', String(index === selected));
      button.disabled = running;
    });
  }

  function addStep(command) {
    restart();
    if (selected < 0) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.addEventListener('click', () => {
        const index = [...queue.children].indexOf(item);
        selected = selected === index ? -1 : index;
        status.textContent = selected < 0 ? 'Обери наступну команду.' :
          'Крок ' + (selected + 1) + '. Обери нову команду або видали цей крок.';
        updateEditor();
      });
      item.append(button);
      queue.append(item);
      program.push(command);
    } else {
      program[selected] = command;
      selected = -1;
    }
    status.textContent = 'Додай команду, запусти робота або натисни крок, щоб змінити його.';
    updateEditor();
  }

  commands.forEach(({ name, icon }, index) => {
    const button = document.createElement('button');
    button.textContent = icon + ' ' + name;
    button.addEventListener('click', () => addStep(index));
    palette.append(button);
  });

  remove.addEventListener('click', () => {
    restart();
    queue.children[selected].remove();
    program.splice(selected, 1);
    selected = -1;
    status.textContent = 'Крок видалено. Обери команду.';
    updateEditor();
    palette.firstElementChild.focus();
  });

  run.addEventListener('click', async () => {
    restart();
    running = true;
    selected = -1;
    updateEditor();
    let message = 'Програма завершилася. Додай команди, щоб дістатися до деталі й підняти її.';
    for (const [index, command] of program.entries()) {
      const button = queue.children[index].firstElementChild;
      const step = 'Крок ' + (index + 1) + '. ';
      button.classList.add('current');
      status.textContent = step + commands[command].name;
      const previousCell = cellAt(x, y);
      const previousAngle = angle;
      if (command === 0) {
        const [dx, dy] = moves[facing];
        const tile = map[y + dy]?.[x + dx];
        if (!tile || tile === '#') {
          message = step + (tile ? 'Попереду ящик.' : 'Попереду край поля.') + ' Зміни маршрут і спробуй ще раз.';
          button.classList.replace('current', 'failed');
          await animateCollision(dx, dy, tile ? cellAt(x + dx, y + dy) : null);
          break;
        }
        x += dx;
        y += dy;
      } else if (command === 3) {
        const found = map[y][x] === 'G';
        if (found && !reducedMotion.matches) {
          await piece.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 320 }).finished;
        }
        button.classList.remove('current');
        if (!found) button.classList.add('failed');
        result.hidden = !found;
        message = found ? 'Є! Робот підняв деталь. Нижче можеш обрати, що спробувати далі.' :
          step + 'Тут немає деталі. Спочатку заїдь на клітинку із шестірнею.';
        break;
      } else {
        facing = (facing + (command === 1 ? 3 : 1)) % 4;
        angle += command === 1 ? -90 : 90;
      }
      await animateStep(previousCell, previousAngle);
      button.classList.remove('current');
    }
    running = false;
    status.textContent = message;
    updateEditor();
  });

  result.querySelectorAll('a[href^="#specialty-"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const card = document.querySelector(link.hash);
      card.focus({ preventScroll: true });
      if (!reducedMotion.matches) {
        card.animate([
          { boxShadow: '0 0 0 0 #1e73be80' },
          { boxShadow: '0 0 0 9px #1e73be40' },
          { boxShadow: '0 0 0 14px #1e73be00' },
        ], { duration: 900, iterations: 2, easing: 'ease-out' });
      }
    });
  });

  restart();
  section.hidden = false;
  document.querySelector('#robot-link').hidden = false;
})();
