import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {escapeHTML, productContent, updateProductPages} from './update-product-content.mjs';
import {renderHome, storeLink, androidLink} from './render-home.mjs';

// Apply the same localized facts before deriving homepage guide cards.
updateProductPages();

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const locales = [
  ['en', '', 'English', ['One puzzle.', 'A clearer mind.'], 'Free to play · No sign-up', 'Sudoku guides', 'Skip to content'],
  ['zh-Hans', 'zh-Hans', '简体中文', ['一格一格，', '找回专注。'], '免费在线玩 · 无需注册', '数独指南', '跳至正文'],
  ['zh-Hant', 'zh-Hant', '繁體中文', ['一格一格，', '找回專注。'], '免費線上玩 · 無需註冊', '數獨指南', '跳至正文'],
  ['ja', 'ja', '日本語', ['ひとマスずつ、', '心を整える。'], '無料でプレイ · 登録不要', '数独ガイド', '本文へ移動'],
  ['ko', 'ko', '한국어', ['한 칸씩,', '차분하게 집중.'], '무료 플레이 · 가입 불필요', '스도쿠 가이드', '본문으로 이동'],
  ['de', 'de', 'Deutsch', ['Ein Rätsel.', 'Ein klarer Kopf.'], 'Kostenlos spielen · Ohne Konto', 'Sudoku-Ratgeber', 'Zum Inhalt'],
  ['fr', 'fr', 'Français', ['Une grille.', 'L’esprit plus clair.'], 'Gratuit · Sans inscription', 'Guides Sudoku', 'Aller au contenu'],
  ['es', 'es', 'Español', ['Un puzzle.', 'Una mente clara.'], 'Gratis · Sin registro', 'Guías de Sudoku', 'Saltar al contenido'],
  ['it', 'it', 'Italiano', ['Un puzzle.', 'Una mente serena.'], 'Gratis · Senza registrazione', 'Guide al Sudoku', 'Vai al contenuto'],
  ['ru', 'ru', 'Русский', ['Одна игра.', 'Ясные мысли.'], 'Бесплатно · Без регистрации', 'О судоку', 'Перейти к содержимому'],
  ['ar', 'ar', 'العربية', ['لغز واحد،', 'وذهن أكثر صفاءً.'], 'لعب مجاني · من دون حساب', 'أدلة سودوكو', 'انتقل إلى المحتوى']
];
const guideNames = ['daily-sudoku-focus', 'printable-sudoku-puzzles', 'infinite-sudoku-generator'];
const navigationLabels = {en: 'Primary navigation', 'zh-Hans': '主要导航', 'zh-Hant': '主要導覽', ja: 'メインナビゲーション', ko: '주 탐색', de: 'Hauptnavigation', fr: 'Navigation principale', es: 'Navegación principal', it: 'Navigazione principale', ru: 'Основная навигация', ar: 'التنقل الرئيسي'};
const homeCopy = JSON.parse(fs.readFileSync(path.join(root, 'scripts/home-i18n.json'), 'utf8'));

for (const [code, folder, , heading, caption, guideHeading, skip] of locales) {
  const prefix = folder ? '../' : '';
  const ui = homeCopy[code];
  const directory = path.join(root, folder);
  for (const filename of fs.readdirSync(directory).filter(name => name.endsWith('.html') && name !== '404.html' && !name.startsWith('google'))) {
    const file = path.join(directory, filename);
    let html = fs.readFileSync(file, 'utf8');
    const route = filename === 'index.html' ? '' : filename.replace(/\.html$/, '');
    const match = html.match(/<nav class="nav"[^>]*>([\s\S]*?)<\/nav>/);
    if (!match) throw new Error(`Missing navigation: ${file}`);
    const links = [...match[1].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)]
      .filter(link => !link[1].includes('nav-download'));
    if (links.length !== 5) throw new Error(`Unexpected navigation: ${file}`);
    const homeText = links[0][2];
    const playText = links[1][2];
    html = html.replace(/<a class="brand"([^>]*)aria-label="[^"]*"/, `<a class="brand"$1aria-label="Infinity Sudoku 9x9 — ${escapeHTML(homeText)}"`);
    const pageTitle = html.match(/<title>([\s\S]*?)<\/title>/)?.[1];
    const pageDesc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
    if (pageTitle && !html.includes('name="twitter:title"')) {
      html = html.replace('</head>', `  <meta name="twitter:title" content="${pageTitle}">\n</head>`);
    }
    if (pageDesc && !html.includes('name="twitter:description"')) {
      html = html.replace('</head>', `  <meta name="twitter:description" content="${pageDesc}">\n</head>`);
    }
    const nav = links.map(link => {
      const href = link[1].match(/href="([^"]+)"/)[1];
      const current = (route === '' && href === './') || href === route;
      return `<a href="${href}"${current ? ' aria-current="page"' : ''}>${link[2]}</a>`;
    }).join('');
    const oldLabel = html.match(/<label class="language-switch">[\s\S]*?<span>([^<]+)<\/span>/);
    const languageLabel = oldLabel?.[1] || 'Language';
    const options = locales.map(([otherCode, otherFolder, name]) => {
      const target = `${prefix}${otherFolder ? otherFolder + '/' : ''}${route}` || './';
      return `<option value="${target}"${otherCode === code ? ' selected' : ''}>${name}</option>`;
    }).join('');
    const label = `<label class="language-switch"><span>${languageLabel}</span><select aria-label="${languageLabel}" onchange="if (this.value) window.location.href=this.value">${options}</select></label>`;
    const toggle = `<button type="button" class="nav-toggle" aria-controls="site-navigation" aria-expanded="false" hidden><span aria-hidden="true"></span><span class="visually-hidden">${escapeHTML(ui.menu)}</span></button>`;
    html = html.replace(/<button type="button" class="nav-toggle"[\s\S]*?<\/button>/, '');
    html = html.replace(/(<\/nav>)\s*<label class="language-switch">[\s\S]*?<\/label>/, '$1');
    html = html.replace(/<nav class="nav"[^>]*>[\s\S]*?<\/nav>/, `${toggle}<nav class="nav" id="site-navigation" aria-label="${navigationLabels[code]}">${nav}</nav>${label}`);
    if (!html.includes('style/refresh.css')) html = html.replace('</head>', `  <link rel="stylesheet" href="${prefix}style/refresh.css">\n</head>`);
    if (!html.includes('style/motion.css')) html = html.replace('</head>', `  <link rel="stylesheet" href="${prefix}style/motion.css">\n</head>`);
    if (!html.includes('scripts/site-chrome.js')) html = html.replace('</head>', `  <script src="${prefix}scripts/site-chrome.js" defer></script>\n</head>`);
    if (!html.includes('scripts/motion-ui.js')) html = html.replace('</head>', `  <script src="${prefix}scripts/motion-ui.js" defer></script>\n</head>`);
    html = html.replace(/<body([^>]*)>/, (_, attrs) => `<body${attrs.replace(/ data-site-design="[^"]*"/g, '')} data-site-design="focus-2026">`);
    // These icons repeat adjacent link text. CSS keeps them decorative without
    // empty-alt <img> elements being reported as missing text by Bing's checker.
    html = html.replace(/<img src="(?:\.\.\/)?favicon\/apple-touch-icon\.png" alt="">/g, '<span class="brand-icon" aria-hidden="true"></span>');
    html = html.replace(/<img class="store-icon" src="(?:\.\.\/)?images\/app-store-icon\.svg" alt="">/g, '<span class="store-icon" aria-hidden="true"></span>');
    if (code === 'ar') html = html.replace(/<html([^>]*)>/, (_, attrs) => `<html${attrs.replace(/ dir="[^"]*"/, '')} dir="rtl">`);
    const mainId = html.match(/<main[^>]*id="([^"]+)"/)?.[1] || 'main-content';
    if (!html.match(/<main[^>]*id=/)) html = html.replace('<main', '<main id="main-content"');
    html = html.replace(/\s*<a class="skip-link"[^>]*>[\s\S]*?<\/a>/, '');
    html = html.replace(/(<body[^>]*>)/, `$1\n  <a class="skip-link" href="#${mainId}">${skip}</a>`);

    if (route === '') {
      if (!html.includes('style/home.css')) html = html.replace('</head>', `  <link rel="stylesheet" href="${prefix}style/home.css">\n  <script src="${prefix}scripts/home-demo.js" defer></script>\n</head>`);
      const storeLabel = html.match(/class="button (?:primary|secondary) store"[^>]*><span class="store-icon" aria-hidden="true"><\/span>([\s\S]*?)<\/a>/)?.[1];
      if (!storeLabel) throw new Error(`Missing App Store action: ${file}`);
      const guides = guideNames.map(name => {
        const content = fs.readFileSync(path.join(directory, `${name}.html`), 'utf8');
        const title = content.match(/<h1>([\s\S]*?)<\/h1>/)?.[1];
        const intro = content.match(/<p class="lead">([\s\S]*?)<\/p>/)?.[1];
        if (!title || !intro) throw new Error(`Missing localized guide copy: ${name}/${code}`);
        return {name, title, intro};
      });
      const main = renderHome({copy:productContent.locales[code], ui, heading, caption, guideHeading, guides, mainId, prefix, store:storeLink(storeLabel), androidHero:androidLink(ui.androidDownload || 'Android APK', 'hero'), androidFinale:androidLink(ui.androidDownload || 'Android APK', 'finale'), code});
      html = html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/, () => main);
    }
    html = html.replace(/<footer class="footer">([\s\S]*?)<\/footer>/, (_, content) => {
      const original = content.match(/^<span>([\s\S]*?)<\/span>/)?.[1] || content;
      return `<footer class="footer"><span>${original}</span><a href="play">${playText}<span aria-hidden="true">&nbsp;↗</span></a></footer>`;
    });
    fs.writeFileSync(file, html);
  }
}
console.log('Refreshed 88 localized pages: shared navigation and interactive homepages.');
