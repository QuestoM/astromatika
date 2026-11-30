// Rebuild the static, JavaScript-free visual edition with: node brand.js
// The guide's editorial copy and color specifications live in BRAND_BOOK.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { areas } from './catalog.js';

const source = readFileSync(new URL('./BRAND_BOOK.md', import.meta.url), 'utf8');
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const inline = text => escape(text)
  .replace(/&lt;bdi dir=&quot;ltr&quot;&gt;(.*?)&lt;\/bdi&gt;/g, '<bdi dir="ltr">$1</bdi>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>')
  .replace(/\[([^\]]+)\]\((\.\/[\w./-]+)\)/g, '<a href="$2">$1</a>');

const documentLines = source.split(/\r?\n/).filter(line => !/^<\/?div\b/.test(line));
const title = documentLines.find(line => line.startsWith('# ')).slice(2);
const chapters = [], lead = [];
let current = lead;
for (const line of documentLines) {
  if (/^# /.test(line)) continue;
  if (/^## /.test(line)) {
    chapters.push({title:line.slice(3),lines:[]});
    current = chapters[chapters.length-1].lines;
  } else current.push(line);
}
const chapterIds = {
  'המפה ושמות המקומות':'map', 'קול שפונה לחוקרת':'voice', 'צבע, כתב ומידות':'palette',
  'איור, סמל וכלי משחק':'art', 'התנהגות הממשק':'interaction', 'תכנון שמוביל ליכולת עצמאית':'learning'
};
chapters.forEach((chapter,i) => { chapter.id=chapterIds[chapter.title] || 'chapter-'+(i+1); });
const splitCells = line => line.replace(/^\||\|$/g,'').split('|').map(cell=>cell.trim());

function table(lines, section) {
  const headings = splitCells(lines[0]), rows = lines.slice(2).map(splitCells);
  if (section === 'palette') {
    return '<div class="palette-grid">'+rows.map(([name,values,usage])=>{
      const colors = [...new Set((values+' '+usage).match(/#[0-9a-fA-F]{6}\b/g) || [])];
      const chips = colors.map(hex=>'<div class="color-sample"><i style="background-color:'+hex+'" aria-hidden="true"></i><code dir="ltr">'+hex+'</code></div>').join('');
      return '<article class="color-card"><h3>'+inline(name)+'</h3><div class="color-samples">'+chips+'</div><small>'+inline(values)+'</small><p>'+inline(usage)+'</p></article>';
    }).join('')+'</div>';
  }
  return '<div class="table-wrap"><table><thead><tr>'+headings.map(h=>'<th scope="col">'+inline(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((c,i)=>i===0?'<th scope="row">'+inline(c)+'</th>':'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function blocks(lines, section) {
  const out=[];
  for (let i=0;i<lines.length;) {
    const line=lines[i].trim();
    if (!line) {i++;continue;}
    if (line.startsWith('|')) {
      const group=[];
      while (i<lines.length && lines[i].startsWith('|')) group.push(lines[i++]);
      out.push(table(group,section));
    } else if (/^(?:- |\d+\. )/.test(line)) {
      const ordered = /^\d/.test(line), pattern = ordered ? /^\d+\. / : /^- /, list=[];
      while (i<lines.length && pattern.test(lines[i])) list.push('<li>'+inline(lines[i++].replace(pattern,''))+'</li>');
      const tag=ordered?'ol':'ul';
      out.push('<'+tag+'>'+list.join('')+'</'+tag+'>');
    } else if (line.startsWith('### ')) {out.push('<h3>'+inline(line.slice(4))+'</h3>');i++;}
    else {out.push('<p>'+inline(line)+'</p>');i++;}
  }
  return out.join('\n');
}

const artwork = [
  ['./assets/radio.webp','תחנת הקשר','תחנת רדיו מאוירת עם אנטנה ומכשירי קשר'],
  ['./assets/keyboard.webp','תא הטייס','תא טייס מאויר שבמרכזו לוח מקשים']
];
const artExamples='<div class="art-pair">'+artwork.map(([src,name,alt])=>'<figure><img loading="lazy" width="780" height="430" src="'+src+'" alt="'+alt+'"><figcaption>'+name+'</figcaption></figure>').join('')+'</div>';
const letterSample='<figure class="type-sample"><figcaption>דוגמאות כתב · <bdi dir="ltr">Rubik</bdi></figcaption><div><span>כותרת ראשית</span><strong class="type-main">מפת האקדמיה</strong></div><div><span>שם משחק</span><strong class="type-game">כוכב הסדרות</strong></div><div><span>הנחיה</span><span class="type-body">גלי מה משתנה בין איבר לאיבר.</span></div></figure>';
const gameExample='<figure class="game-demo"><img loading="lazy" src="./assets/world-violet.webp" alt="" width="390" height="205"><div><figcaption>דוגמה לכרטיס משחק</figcaption><h3>כוכב הסדרות</h3><p>גלי מה משתנה בין איבר לאיבר.</p><a class="primary" href="./math.html?world=0">התחילי משימה <span aria-hidden="true">←</span></a></div></figure>';

const areaSamples = '<nav class="area-samples" aria-label="דוגמאות לארבעת אזורי האקדמיה">'+areas.map(area=>
  '<a href="./#area/'+encodeURIComponent(area.id)+'"><img loading="lazy" alt="" width="380" height="188" src="./assets/'+escape(area.art)+'"><span>'+escape(area.title)+' <b aria-hidden="true">←</b></span></a>'
).join('')+'</nav>';
const contents=chapters.map(c=>'<li><a href="#'+c.id+'">'+escape(c.title)+'</a></li>').join('');
const intro=lead.filter(line=>line.trim());
const content=chapters.map(chapter=>{
  let body=blocks(chapter.lines,chapter.id);
  if(chapter.id==='map') body=areaSamples+body;
  if(chapter.id==='palette') body+=letterSample;
  if(chapter.id==='art') body=artExamples+body;
  if(chapter.id==='interaction') body=gameExample+body;
  return '<section class="book-chapter" id="'+chapter.id+'" aria-labelledby="heading-'+chapter.id+'"><h2 id="heading-'+chapter.id+'">'+escape(chapter.title)+'</h2>'+body+'</section>';
}).join('\n');
const html='<!doctype html>\n<!-- Static edition of BRAND_BOOK.md. Regenerate with node brand.js. -->\n'+
'<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#16233e"><title>'+escape(title)+' · אסטרו־מתיקה</title><link rel="icon" href="./assets/orbit.svg"><link rel="stylesheet" href="./station.css"><link rel="stylesheet" href="./brand.css"></head><body id="top">'+
'<a class="skip-link" href="#book">דילוג לספר המותג</a><header class="station-mast"><div class="station-wrap book-mast"><a class="station-brand" href="./#home"><span><img src="./assets/brand.svg" alt=""></span>אסטרו־מתיקה</a><a class="back-home" href="./#home">מפת האקדמיה <span aria-hidden="true">←</span></a></div></header>'+
'<main id="book" class="station-wrap"><header class="book-cover"><div><h1>'+escape(title)+'</h1><p>'+inline(intro[0])+'</p><a class="cover-link" href="#contents">לתוכן העניינים <span aria-hidden="true">↓</span></a></div></header>'+
'<div class="book-columns"><nav class="book-toc" id="contents" aria-label="תוכן העניינים"><h2>תוכן העניינים</h2><ol>'+contents+'</ol><a class="source-link" href="./BRAND_BOOK.md">למסמך המקור <span aria-hidden="true">←</span></a></nav>'+
'<article class="book-text"><div class="book-summary">'+intro.slice(1).map(s=>'<p>'+inline(s)+'</p>').join('')+'</div>'+content+'</article></div></main>'+
'<footer class="station-wrap book-foot"><a href="./#home">חזרה למפת האקדמיה ←</a><a href="#top">לראש הספר ↑</a></footer></body></html>\n';
writeFileSync(new URL('./brand.html', import.meta.url),html);
