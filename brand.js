// Regenerate the visual edition from its editorial source with node brand.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { areas, catalogDestination } from './catalog.js';

const source = readFileSync(new URL('./BRAND_BOOK.md', import.meta.url), 'utf8');
const escape = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const inline = (text) =>
  escape(text)
    .replace(/&lt;bdi dir=&quot;ltr&quot;&gt;(.*?)&lt;\/bdi&gt;/g, '<bdi dir="ltr">$1</bdi>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>')
    .replace(/\[([^\]]+)\]\(#([^\s)]+)\)/g, (full, label, anchor) => {
      const section = Object.entries(ids).find(([title]) => title.replaceAll(' ', '-') === anchor);
      return section ? '<a href="#' + section[1] + '">' + label + '</a>' : full;
    })
    .replace(/\[([^\]]+)\]\((\.\/[\w./-]+)\)/g, (_, label, path) => {
      const url = ['./LEARNING_DESIGN.md', './SCIENCE_DESIGN.md'].includes(path)
        ? 'https://github.com/QuestoM/astromatika/blob/main/' + path.slice(2)
        : path;
      return '<a href="' + url + '">' + label + '</a>';
    });
const ids = {
  'המפה ושמות המקומות': 'map',
  'צוות האקדמיה': 'crew',
  'קול שפונה לחוקרת': 'voice',
  'צבע, כתב ומידות': 'palette',
  'איור, סמל וכלי משחק': 'art',
  'המחשה מדעית': 'science',
  'מסך אחד בכל רגע': 'screen',
  'התנהגות הממשק': 'interaction',
  'תרגול לפי שליטה': 'mastery',
  'תכנון שמוביל ליכולת עצמאית': 'learning',
};
const art = {
  intro: 'bridge',
  map: 'area-thinking',
  crew: 'area-thinking',
  voice: 'area-classroom',
  palette: 'world-violet',
  art: 'area-english',
  science: 'astronomy-dome',
  screen: 'area-skills',
  interaction: 'keyboard',
  mastery: 'area-classroom',
  learning: 'radio',
};
const chapters = [{ id: 'intro', title: 'ספר המותג של משחוק', blocks: [] }];
const lines = source.split(/\r?\n/);
let chapter = chapters[0],
  ordered = 0;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  if (!line || line.startsWith('<') || line.startsWith('# ')) continue;
  if (line.startsWith('## ')) {
    const title = line.slice(3);
    chapter = { id: ids[title], title, blocks: [] };
    if (!chapter.id) throw Error('Define a stable chapter link for ' + title);
    chapters.push(chapter);
    continue;
  }
  if (line.startsWith('### ')) {
    chapter.blocks.push('<h3>' + inline(line.slice(4)) + '</h3>');
    continue;
  }
  if (line.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].trim().startsWith('|'))
      rows.push(
        lines[i++]
          .trim()
          .slice(1, -1)
          .split('|')
          .map((s) => s.trim()),
      );
    i--;
    for (const [label, ...cells] of rows.slice(2)) {
      const colors =
        chapter.id === 'palette'
          ? [...new Set(cells.join(' ').match(/#[0-9A-Fa-f]{6}/g) || [])]
          : [];
      const chips = colors
        .map((c) => '<i aria-hidden="true" class="swatch" style="background:' + c + '"></i>')
        .join('');
      chapter.blocks.push(
        '<div class="book-entry">' +
          chips +
          '<strong>' +
          inline(label) +
          '</strong> ' +
          cells.map(inline).join(' · ') +
          '</div>',
      );
    }
    continue;
  }
  const list = line.match(/^(\d+\.|-) (.+)/);
  if (list) {
    ordered = list[1] === '-' ? 0 : Number.parseInt(list[1]);
    chapter.blocks.push(
      '<p class="book-item">' + (ordered ? ordered + '. ' : '• ') + inline(list[2]) + '</p>',
    );
  } else chapter.blocks.push('<p>' + inline(line) + '</p>');
}
const plate = (items) =>
  '<div class="book-plates">' +
  items
    .map(
      ([href, cover, label]) =>
        '<a href="' +
        href +
        '"><img alt="" src="./assets/' +
        cover +
        '.webp"><b>' +
        label +
        '</b></a>',
    )
    .join('') +
  '</div>';
const get = (id) => chapters.find((c) => c.id === id);
// Separate plate rows can paginate intact on short and narrow screens.
function pairs(items, render) {
  const rows = [];
  for (let first = 0; first < items.length; first += 2) {
    rows.push(render(items.slice(first, first + 2)));
  }
  return rows;
}
get('map').blocks.push(
  ...pairs(
    areas.map((a) => {
      const destination = catalogDestination(a) || '#area/' + a.id;
      return [
        destination.startsWith('#') ? './' + destination : destination,
        a.art.slice(0, -5),
        a.title,
      ];
    }),
    plate,
  ),
);
const crew = [
  ['kepler', 'פרופסור קפלר', './math.html'],
  ['roni', 'רוני', './#area/skills'],
  ['luma', 'לומה', './#area/classroom'],
  ['pip', 'פיפ', './#area/english'],
  ['nitza', 'ניצה', './#physics'],
  ['lyra', 'לירה', './#astronomy'],
];
get('crew').blocks.splice(
  1,
  0,
  ...pairs(
    crew,
    (row) =>
      '<div class="book-plates">' +
      row
        .map(
          ([id, name, href]) =>
            '<a href="' +
            href +
            '"><img alt="" style="object-fit:contain;background:#f2edf6" src="./assets/crew-' +
            id +
            '.webp"><b>' +
            name +
            '</b></a>',
        )
        .join('') +
      '</div>',
  ),
);
get('science').blocks.splice(
  1,
  0,
  plate([
    ['./#physics', 'physics-lab', 'למעבדה של ניצה'],
    ['./#astronomy', 'astronomy-dome', 'למצפה של לירה'],
  ]),
);
get('art').blocks.unshift(
  plate([
    ['./#morse', 'radio', 'תחנת הקשר'],
    ['./#typing', 'keyboard', 'תא הטייס'],
  ]),
);
get('palette').blocks.push(
  '<p class="type-sample"><small>Rubik · דוגמת כתב</small><strong>מפת האקדמיה</strong> גלי מה משתנה בין איבר לאיבר.</p>',
);
get('interaction').blocks.push(
  '<p><a class="book-link" href="./math.html?world=0">לכרטיס המשחק · כוכב הסדרות ←</a></p>',
);
const options = chapters
  .map((c) => '<option value="' + c.id + '">' + escape(c.title) + '</option>')
  .join('');
const templates = chapters
  .map(
    (c) =>
      '<template data-chapter="' +
      c.id +
      '" data-title="' +
      escape(c.title) +
      '" data-art="' +
      art[c.id] +
      '">' +
      c.blocks.join('\n') +
      '</template>',
  )
  .join('\n');
const html =
  '<!doctype html>\n<!-- Generated from BRAND_BOOK.md using node brand.js. -->\n' +
  '<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#16233e"><title>ספר המותג · משחוק</title><link rel="icon" href="./assets/orbit.svg?v=2"><link rel="stylesheet" href="./station.css?v=12"><link rel="stylesheet" href="./brand.css?v=3"><link rel="stylesheet" href="./academy-header.css?v=8"><script src="./assets/vendor/fflate/fflate-0.8.2.min.js"></script><script src="./accounts.js?v=14"></script><script src="./voice-lines.js?v=16"></script><script src="./academy-voice.js?v=5"></script><script src="./academy-header.js?v=14"></script></head><body class="book-shell">' +
  '<academy-header context="book"></academy-header>' +
  '<main class="station-wrap book-main"><aside class="book-cover" aria-hidden="true"><span>ספר המותג</span></aside><section class="book-reader" aria-label="קורא ספר המותג"><div class="book-nav"><label for="book-index">בחירת פרק</label><select id="book-index">' +
  options +
  '</select></div><h1 tabindex="-1" id="book-title">' +
  chapters[0].title +
  '</h1><div class="paper"><article class="book-sheet" id="book-page" aria-labelledby="book-title"></article><div class="book-sheet measure" aria-hidden="true" inert></div></div>' +
  '<nav class="book-controls" aria-label="דפדוף בספר"><button type="button" id="prev">→ הקודם</button><span id="book-place" aria-live="polite"></span><button type="button" id="next">הבא ←</button></nav></section></main>' +
  '<footer class="station-wrap station-footer"><a href="https://github.com/QuestoM/astromatika/blob/main/BRAND_BOOK.md">מסמך המקור</a><a href="https://github.com/QuestoM/astromatika/blob/main/LEARNING_DESIGN.md">אפיון הלמידה</a></footer>' +
  '<noscript><a href="https://github.com/QuestoM/astromatika/blob/main/BRAND_BOOK.md">לקריאת ספר המותג המלא</a></noscript>' +
  templates +
  '<script type="module" src="./book-reader.js?v=8"></script></body></html>\n';
writeFileSync(new URL('./brand.html', import.meta.url), html);
