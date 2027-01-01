import {appFAQs, escapeHTML as e, productContent} from './update-product-content.mjs';

const puzzle = '534078910072090340198302567859700400400803791003900000960537280207019030305286109';
const solution = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const firstCell = 3;
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
const linkArrow = '<span class="lp-link-arrow" aria-hidden="true">↗</span>';
const themes = [
  ['light', ''], ['dark', ''], ['ink', 'ink-river.webp'],
  ['garden', 'classical-garden.webp'], ['sea', 'deepsea.webp'], ['landscape', 'green-landscape.webp']
];
const devices = [
  ['ios', 'iPhone · iPad', [['ios-light', 'iPhone', 414, 900], ['ipad-dark', 'iPad', 626, 900]]],
  ['android', 'Android', [['android-main', 'Android', 414, 920]]],
  ['mac', 'Mac', [['mac-main', 'Mac', 1100, 688]]],
  ['tv', 'Apple TV', [['tvos-main', 'Apple TV', 1100, 618]]]
];

function peer(i, j) {
  return Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 ||
    (Math.floor(i / 27) === Math.floor(j / 27) && Math.floor(i % 9 / 3) === Math.floor(j % 9 / 3));
}

function grid(ui, interactive = false, preview = false) {
  const rows = Array.from({length: 9}, (_, row) => {
    const cells = [...puzzle.slice(row * 9, row * 9 + 9)].map((value, column) => {
      const index = row * 9 + column;
      const digit = value === '0' ? '' : value;
      const state = index === firstCell ? ' data-selected' : peer(index, firstCell) ? ' data-peer' : '';
      if (!interactive) {
        const label = preview && index === firstCell ? '<small data-example-digit hidden>6</small>' : digit;
        return `<span class="lp-cell"${preview ? state : ''}>${label}</span>`;
      }
      const position = ui.gridCell.replace('{row}', row + 1).replace('{col}', column + 1);
      return `<div class="lp-cell" role="gridcell" aria-selected="${index === firstCell}"${state}><button type="button" tabindex="-1" disabled data-cell="${index}" data-position="${e(position)}" aria-label="${e(digit ? position + ', ' + digit : position)}">${digit}</button></div>`;
    }).join('');
    return `<div class="lp-grid-row"${interactive ? ' role="row"' : ''}>${cells}</div>`;
  }).join('\n');
  const attrs = interactive ? `role="grid" aria-label="${e(ui.board)}" data-demo-grid data-puzzle="${puzzle}" data-solution="${solution}"` : 'aria-hidden="true"';
  return `<div class="lp-grid" dir="ltr" ${attrs}>${rows}</div>`;
}

function tabs(id, label, entries) {
  return `<div class="lp-tabs lp-${id}-tabs" role="tablist" aria-label="${e(label)}">${entries.map(([key, title, attrs = '', mark = '', badge = ''], i) =>
    `<button type="button" role="tab" id="${id}-tab-${key}" aria-controls="${id}-panel-${key}" disabled aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"${attrs ? ` ${attrs}` : ''}>${mark}<span>${e(title)}</span>${badge}</button>`
  ).join('')}</div>`;
}

export function renderHome({copy, ui, heading, caption, guideHeading, guides, mainId, prefix, store, androidHero, androidFinale, code}) {
  const play = `<a class="button web-play" href="play">${e(ui.play)}${arrow}</a>`;
  const heroActions = `<div class="lp-actions">${play}${store}${androidHero}</div>`;
  const finaleActions = `<div class="lp-actions">${play}${store}${androidFinale}</div>`;
  const eyebrow = value => `<p class="lp-eyebrow">${e(value)}</p>`;
  const info = (title, body) => `<div class="lp-feature-copy"><h2>${e(title)}</h2><p>${e(body)}</p></div>`;
  const weekdays = new Intl.DateTimeFormat(code, {weekday: 'narrow', timeZone: 'UTC'});
  const week = Array.from({length: 7}, (_, i) => `<span>${e(weekdays.format(Date.UTC(2024, 0, 1 + i)))}</span>`).join('');
  const faq = appFAQs(copy);

  return `<main id="${mainId}" class="landing" tabindex="-1">
  <div class="lp-duo" data-duo>
    <section class="lp-hero">
      ${eyebrow(ui.kicker)}
      <h1><span>${e(heading[0])}</span><span>${e(heading[1])}</span></h1>
      <p class="lp-lead">${e(ui.tagline)}</p>
      ${heroActions}
      <p class="lp-platforms"><span aria-hidden="true"></span>iPhone · iPad · Mac · Apple TV · Android</p>
    </section>
    <section class="lp-demo-track" aria-labelledby="demo-title">
      <div class="lp-demo" id="home-demo" data-demo>
        <div class="lp-demo-head"><h2 id="demo-title">${e(ui.board)}</h2><button type="button" class="lp-quiet" data-reset disabled>${e(ui.reset)}</button></div>
        <div class="lp-progress-wrap" aria-hidden="true"><div class="lp-progress-track"><div class="lp-progress-fill" data-demo-progress-fill></div></div><span class="lp-progress-pct" data-demo-progress-pct>56%</span></div>
        ${grid(ui, true)}
        <div class="lp-keypad" dir="ltr">${Array.from({length: 9}, (_, i) => `<button type="button" data-number="${i + 1}" disabled>${i + 1}</button>`).join('')}</div>
        <div class="lp-demo-tools"><button type="button" class="lp-switch" data-candidates aria-pressed="false" disabled><span aria-hidden="true"></span>${e(ui.candidates)}</button><a href="play">${e(ui.play)}${linkArrow}</a></div>
        <p class="lp-demo-status" role="status" data-status data-select="${e(ui.select)}" data-wrong="${e(ui.wrong)}" data-correct="${e(ui.correct)}" data-complete="${e(ui.complete)}">${e(ui.select)}</p>
      </div>
    </section>
    <section class="lp-walkthrough" aria-labelledby="walkthrough-title">
      <h2 id="walkthrough-title">${e(ui.walkthrough)}</h2>
      <ol class="lp-steps">${ui.steps.map(([title, description], i) => `<li><button type="button" data-step="${i}" aria-controls="home-demo" aria-pressed="${i === 0}" disabled><span class="lp-step-number" aria-hidden="true">0${i + 1}</span><span><strong>${e(title)}</strong><small>${e(description)}</small></span></button></li>`).join('')}</ol>
    </section>
  </div>

  <section class="lp-band lp-themes" id="themes" aria-labelledby="theme-title">
    <div class="lp-band-head" data-reveal><h2 id="theme-title">${e(ui.themes)}</h2></div>
    <div class="lp-theme-stage" data-theme-stage data-theme="light">
      ${themes.map(([key, src], i) => `<div class="lp-theme-panel" id="theme-panel-${key}" role="tabpanel" aria-labelledby="theme-tab-${key}"${i === 0 ? '' : ' hidden'}${src ? ` data-image="${prefix}images/themes/${src}"` : ''}></div>`).join('')}
      <div class="lp-theme-glass">${grid(ui)}</div>
    </div>
    ${tabs('theme', ui.themes, themes.map(([key, art], i) => [key, ui.themeNames[i], `data-theme-choice="${key}"`, `<span class="lp-swatch" data-theme="${key}" aria-hidden="true"></span>`, art ? '<small class="lp-pro">Pro</small>' : '']))}
    <p class="lp-band-note">${e(ui.themeNote)}</p>
  </section>

  <div class="lp-features">
    <section class="lp-feature" data-reveal>
      ${info(copy.daily.title, copy.daily.body)}
      <div class="lp-feature-art lp-daily" aria-hidden="true">
        <div class="lp-day-card"><div><span class="lp-day-date" data-locale="${e(code)}"></span><strong>${e(ui.dailySample)}</strong></div>${grid(ui)}</div>
        <div class="lp-week-card"><strong>${e(ui.week)}</strong><div class="lp-week">${week}</div></div>
      </div>
    </section>
    <section class="lp-feature lp-feature-flip" data-reveal>
      ${info(copy.candidates.title, copy.candidates.body)}
      <div class="lp-feature-art lp-candidate-art">
        <div class="lp-candidate-card">
          <button type="button" class="lp-switch" aria-pressed="false" aria-label="${e(ui.candidatesSample)}" data-example disabled><span aria-hidden="true"></span>${e(ui.candidates)}</button>
          ${grid(ui, false, true)}
          <div class="lp-example-choices" dir="ltr" aria-hidden="true">${Array.from({length: 9}, (_, i) => `<span${i === 5 ? ' data-fits' : ''}>${i + 1}</span>`).join('')}</div>
        </div>
      </div>
    </section>
    <section class="lp-feature" data-reveal>
      ${info(copy.printHeading, copy.print)}
      <div class="lp-feature-art lp-print" aria-hidden="true"><div class="lp-paper"><strong>Infinity Sudoku</strong><span>${e(ui.printSample)}</span>${grid(ui)}</div></div>
    </section>
  </div>

  <section class="lp-band lp-showcase" aria-labelledby="showcase-title">
    <div class="lp-band-head" data-reveal>${eyebrow('iPhone · iPad · Mac · Apple TV · Android')}<h2 id="showcase-title">${e(copy.platformTitle)}</h2></div>
    ${tabs('device', copy.platformTitle, devices.map(([key, title]) => [key, title]))}
    <div class="lp-device-stage">
      ${devices.map(([key, title, shots], i) => `<div class="lp-device-panel" id="device-panel-${key}" role="tabpanel" aria-labelledby="device-tab-${key}" tabindex="0"${i ? ' hidden' : ''}>
        <div class="lp-device-pictures" data-device="${key}">${shots.map(([file, alt, width, height]) => `<img src="${prefix}images/showcase/${file}.webp" width="${width}" height="${height}" alt="Infinity Sudoku · ${alt}" loading="lazy" decoding="async">`).join('')}</div>
        <p class="lp-band-note">${e(copy.platforms[key])}</p>
      </div>`).join('')}
    </div>
    <p class="lp-print-note">${e(copy.print)}</p>
  </section>

  <section class="lp-comparison" aria-labelledby="comparison-title" data-reveal>
    <h2 id="comparison-title">${e(ui.comparison)}</h2>
    <div class="lp-compare-grid">
      <article><h3>${e(ui.browser)}</h3><p>${e(ui.endNote)}</p><p>${e(ui.browserBody)}</p><a href="play">${e(ui.play)}${linkArrow}</a></article>
      <article><h3>${e(ui.app)}</h3><p>${e(copy.intro)}</p><ul>${[copy.daily.title, copy.candidates.title, copy.themes.title, copy.printHeading].map(item => `<li>${e(item)}</li>`).join('')}</ul></article>
    </div>
  </section>

  <section class="lp-faq" aria-labelledby="faq-title" data-reveal>
    <h2 id="faq-title">${e(copy.faqTitle)}</h2>
    <div>${faq.map(([question, answer]) => `<details><summary>${e(question)}<span aria-hidden="true"></span></summary><p>${e(answer)}</p></details>`).join('')}</div>
  </section>

  <div class="lp-band lp-finale">
    <section class="lp-guides" aria-labelledby="guides-title" data-reveal>
      <h2 id="guides-title">${e(guideHeading)}</h2>
      <div class="lp-guide-grid">${guides.map(({name, title, intro}) => `<article><h3><a href="${name}">${title}${linkArrow}</a></h3><p>${intro}</p></article>`).join('')}</div>
    </section>
    <section class="lp-cta">
      <h2>${e(ui.endTitle)}</h2>
      ${finaleActions}
      <p>${e(caption)}</p>
    </section>
  </div>
</main>`;
}

export function storeLink(label) {
  return `<a class="button secondary store" href="https://apps.apple.com/app/id${productContent.appId}" target="_blank" rel="noopener"><span class="store-icon" aria-hidden="true"></span>${label}</a>`;
}

export function androidLink(label, source = 'hero') {
  return `<a class="button secondary android-dl" href="https://infsudoku-api.luopeike.com/downloads/android/InfinitySudoku-latest.apk?src=${e(source)}" data-apk-download data-apk-source="${e(source)}"><svg class="android-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg><span>${e(label)}</span><small class="android-badge">APK</small></a>`;
}
