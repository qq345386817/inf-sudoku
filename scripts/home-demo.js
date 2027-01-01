(() => {
  const host = document.querySelector('[data-demo]');
  const grid = host?.querySelector('[data-demo-grid]');
  if (!grid) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 960px)');
  const puzzle = [...grid.dataset.puzzle].map(Number);
  const solution = [...grid.dataset.solution].map(Number);
  const cells = [...grid.querySelectorAll('[data-cell]')];
  const candidatesToggle = host.querySelector('[data-candidates]');
  const status = host.querySelector('[data-status]');
  const tutorialCells = [3, 17, 37];
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const peers = (a, b) => Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 ||
    (Math.floor(a / 27) === Math.floor(b / 27) && Math.floor(a % 9 / 3) === Math.floor(b % 9 / 3));

  function createBoard() {
    let board = [...puzzle];
    let selected = tutorialCells[0];
    let candidatesOn = false;
    let manual = false;

    function render({wrong = false, placed = false} = {}) {
      const selectedValue = board[selected];
      const unavailable = new Set(board.filter((_, i) => peers(i, selected)));
      const candidates = candidatesOn && !selectedValue ? digits.filter(value => !unavailable.has(value)) : [];
      cells.forEach((cell, i) => {
        const square = cell.parentElement;
        const active = i === selected;
        const value = board[i];
        square.toggleAttribute('data-selected', active);
        square.toggleAttribute('data-peer', !active && peers(i, selected));
        square.toggleAttribute('data-same', !active && Boolean(selectedValue) && value === selectedValue);
        square.toggleAttribute('data-user', !puzzle[i] && Boolean(value));
        square.toggleAttribute('data-wrong', active && wrong);
        square.toggleAttribute('data-placed', active && placed);
        square.setAttribute('aria-selected', String(active));
        cell.tabIndex = active ? 0 : -1;
        cell.textContent = value || '';
        let label = cell.dataset.position;
        if (value) label += ', ' + value;
        if (active && candidates.length) {
          const notes = document.createElement('span');
          notes.className = 'lp-candidate';
          notes.setAttribute('aria-hidden', 'true');
          notes.toggleAttribute('data-many', candidates.length > 1);
          for (const candidate of candidates) {
            const note = document.createElement('span');
            note.textContent = candidate;
            notes.append(note);
          }
          cell.append(notes);
          label += ', ' + candidatesToggle.textContent.trim() + ' ' + candidates.join(', ');
        }
        cell.setAttribute('aria-label', label);
      });
      candidatesToggle.setAttribute('aria-pressed', String(candidatesOn));
      const filled = board.filter(Boolean).length;
      const pct = Math.round((filled / 81) * 100);
      const fillEl = host.querySelector('[data-demo-progress-fill]');
      const pctEl = host.querySelector('[data-demo-progress-pct]');
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (pctEl) {
        if (window.InfSudokuMotion?.renderNumberFlow) window.InfSudokuMotion.renderNumberFlow(pctEl, `${pct}%`);
        else pctEl.textContent = `${pct}%`;
      }
    }

    function feedback(key) {
      host.dataset.feedback = key;
      if (status.textContent !== status.dataset[key]) status.textContent = status.dataset[key];
    }

    function takeOver() {
      if (manual) return;
      manual = true;
      board = [...puzzle];
      candidatesOn = false;
      host.setAttribute('data-manual', '');
    }

    function select(index) {
      takeOver();
      selected = index;
      feedback(board.every(Boolean) ? 'complete' : 'select');
      render();
    }

    function enter(value) {
      takeOver();
      if (puzzle[selected]) {
        feedback('select');
        render();
        return;
      }

      if (value && value !== solution[selected]) {
        feedback('wrong');
        render({wrong: true});
        return;
      }

      const changed = board[selected] !== value;
      board[selected] = value;
      feedback(board.every(Boolean) ? 'complete' : value ? 'correct' : 'select');
      render({placed: Boolean(value) && changed});
    }

    function showStep(step, target = tutorialCells[0], force = false) {
      if (manual && !force) return;
      if (force) {
        manual = false;
        host.removeAttribute('data-manual');
      }
      board = [...puzzle];
      selected = target;
      candidatesOn = step === 1;
      if (step === 2) board[selected] = solution[selected];
      feedback(step === 2 ? 'correct' : 'select');
      render({placed: step === 2});
    }

    grid.addEventListener('click', event => {
      const cell = event.target.closest('[data-cell]');
      if (cell) select(Number(cell.dataset.cell));
    });
    grid.addEventListener('keydown', event => {
      if (!event.target.closest('[data-cell]') || event.altKey || event.metaKey || event.ctrlKey) return;
      const directions = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9};
      if (Object.hasOwn(directions, event.key)) {
        event.preventDefault();
        const index = Number(event.target.closest('[data-cell]').dataset.cell);
        const next = index + directions[event.key];
        const crossesRow = Math.abs(directions[event.key]) === 1 && Math.floor(index / 9) !== Math.floor(next / 9);
        if (next >= 0 && next < 81 && !crossesRow) {
          select(next);
          cells[next].focus({preventScroll: true});
        }
      } else if (/^[1-9]$/.test(event.key) || ['Backspace', 'Delete', '0'].includes(event.key)) {
        event.preventDefault();
        selected = Number(event.target.closest('[data-cell]').dataset.cell);
        enter(Number(event.key) || 0);
      }
    });
    host.querySelectorAll('[data-number]').forEach(button => {
      button.addEventListener('click', () => enter(Number(button.dataset.number)));
    });
    candidatesToggle.addEventListener('click', () => {
      const turnOn = !candidatesOn;
      takeOver();
      candidatesOn = turnOn;
      render();
      feedback(board.every(Boolean) ? 'complete' : 'select');
    });
    host.querySelector('[data-reset]').addEventListener('click', () => {
      takeOver();
      board = [...puzzle];
      selected = tutorialCells[0];
      candidatesOn = false;
      feedback('select');
      render();
    });
    host.querySelectorAll('button:disabled').forEach(button => { button.disabled = false; });
    if (window.InfSudokuMotion?.attachDigitDrag) {
      window.InfSudokuMotion.attachDigitDrag({
        pad: host.querySelector('.lp-keypad'),
        buttonSelector: '[data-number]',
        board: grid,
        cellSelector: '.lp-cell',
        isEditable: (idx) => !puzzle[idx],
        getPeers: peers,
        onDrop: (idx, num) => {
          select(idx);
          enter(num);
        }
      });
    }
    render();

    return {showStep, isManual: () => manual};
  }

  function connectWalkthrough(board) {
    const duo = host.closest('[data-duo]');
    const track = duo.querySelector('.lp-walkthrough');
    const steps = [...track.querySelectorAll('[data-step]')];
    let frame = 0;
    let scrollStep = -1;
    let currentStep = 0;
    let target = 0;
    let guided = false;

    function activate(index, cell, force = false) {
      currentStep = index;
      steps.forEach((step, i) => step.setAttribute('aria-pressed', String(i === index)));
      board.showStep(index, cell, force);
    }

    function syncScroll() {
      frame = 0;
      const bounds = duo.getBoundingClientRect();
      const travel = Math.max(1, bounds.height - innerHeight * .6);
      const progress = Math.max(0, Math.min(1, -bounds.top / travel));
      if (!reduced.matches) duo.style.setProperty('--duo-p', progress.toFixed(3));

      if (!desktop.matches || reduced.matches || host.contains(document.activeElement) ||
          track.contains(document.activeElement) || bounds.bottom < 104) return;
      const stepStart = track.getBoundingClientRect().top;
      const stage = steps.reduce((last, step, i) => step.getBoundingClientRect().top < innerHeight * .82 ? i : last, -1);
      const next = stepStart < innerHeight * .85 ? Math.max(0, stage) : -1;
      if (next === scrollStep) return;
      scrollStep = next;
      if (next !== -1) {
        guided = true;
        activate(next);
      } else {
        guided = false;
      }
    }

    function requestUpdate() {
      if (!frame) frame = requestAnimationFrame(syncScroll);
    }
    steps.forEach((step, i) => {
      step.disabled = false;
      step.addEventListener('click', () => {
        guided = true;
        activate(i, tutorialCells[0], true);
        if (!desktop.matches) {
          host.scrollIntoView({block: 'center', behavior: reduced.matches ? 'instant' : 'smooth'});
        }
      });
    });
    window.addEventListener('scroll', requestUpdate, {passive: true});
    window.addEventListener('resize', requestUpdate);
    host.addEventListener('focusout', requestUpdate);
    track.addEventListener('focusout', requestUpdate);
    reduced.addEventListener('change', () => {
      if (reduced.matches) {
        duo.style.removeProperty('--duo-p');
        if (!board.isManual()) activate(0);
      } else {
        requestUpdate();
      }
    });

    window.setInterval(() => {
      const bounds = host.getBoundingClientRect();
      if (guided || document.hidden || reduced.matches || board.isManual() ||
          host.contains(document.activeElement) || track.contains(document.activeElement) ||
          bounds.bottom < 104 || bounds.top > innerHeight || host.matches(':hover')) return;

      const next = (currentStep + 1) % steps.length;
      if (next === 0) target = (target + 1) % tutorialCells.length;
      activate(next, tutorialCells[target]);
    }, 2600);
    syncScroll();
  }

  function connectTabs(name, onSelect = () => {}) {
    const list = document.querySelector('.lp-' + name + '-tabs');
    const tabs = [...list.querySelectorAll('[role="tab"]')];
    const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

    function select(index) {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      onSelect(tabs[index], panels[index]);
    }

    tabs.forEach((tab, i) => {
      tab.disabled = false;
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', event => {
        const rtl = getComputedStyle(list).direction === 'rtl';
        const direction = rtl ? -1 : 1;
        const destinations = {ArrowLeft: i - direction, ArrowRight: i + direction, Home: 0, End: tabs.length - 1};
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        const next = (destinations[event.key] + tabs.length) % tabs.length;
        select(next);
        tabs[next].focus();
      });
    });
  }

  const board = createBoard();
  connectWalkthrough(board);
  const stage = document.querySelector('[data-theme-stage]');
  connectTabs('theme', (tab, panel) => {
    stage.dataset.theme = tab.dataset.themeChoice;
    if (panel.dataset.image && !panel.querySelector('img')) {
      const art = new Image();
      art.alt = '';
      art.decoding = 'async';
      art.loading = 'eager';
      art.src = panel.dataset.image;
      panel.append(art);
    }
  });
  connectTabs('device');

  const date = document.querySelector('.lp-day-date');
  const week = [...document.querySelectorAll('.lp-week span')];
  const formatter = new Intl.DateTimeFormat(date.dataset.locale, {month: 'short', day: 'numeric'});
  function updateToday() {
    const today = new Date();
    date.textContent = formatter.format(today);
    const index = (today.getDay() + 6) % 7;
    week.forEach((day, i) => day.toggleAttribute('data-today-dot', i === index));
  }
  updateToday();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateToday();
  });

  const example = document.querySelector('[data-example]');
  const exampleDigit = document.querySelector('[data-example-digit]');
  example.disabled = false;
  example.addEventListener('click', () => {
    const on = example.getAttribute('aria-pressed') !== 'true';
    example.setAttribute('aria-pressed', String(on));
    example.closest('.lp-candidate-card').toggleAttribute('data-predicting', on);
    exampleDigit.hidden = !on;
  });
  if ('IntersectionObserver' in window && !reduced.matches) {
    const landing = document.querySelector('.landing');
    const sections = [...document.querySelectorAll('[data-reveal]')];
    for (const section of sections) {
      if (section.getBoundingClientRect().top < innerHeight * .92) {
        section.setAttribute('data-revealed', '');
      }
    }
    landing?.setAttribute('data-reveal-ready', '');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-revealed', '');
        observer.unobserve(entry.target);
      }
    }, {threshold: .12, rootMargin: '0px 0px -4% 0px'});
    sections.filter(section => !section.hasAttribute('data-revealed')).forEach(section => observer.observe(section));
  }
})();
