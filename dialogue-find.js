import { image } from './dialogue-catalog.js';
import { faces, finds, speakerAt } from './dialogue-stories.js';
import { playSecret } from './dialogue-player.js';
import { propIcon } from './dialogue-props.js';
export { faces, finds };

const label = {peek:'מה מסתתר בפנים?',zoom:'מה רואים מקרוב?',sound:'מה שומעים?',spin:'לסובב',flutter:'להעיף',trail:'לאן זה זז?',bounce:'להקפיץ',spark:'מה מנצנץ?'};

// A round close-up of one character. It comes from the first panel that shows
// both, so the same two portraits return on pages where someone is off-screen.
export function portrait(id,actor) {
  const cast = faces[id];
  const together = cast.findIndex(pair => pair.every(Boolean));
  const panel = together<0 ? cast.findIndex(pair => pair[actor]) : together;
  if (panel<0) return '';
  const [x,y] = cast[panel][actor];
  return `<i class="dt-portrait" aria-hidden="true" style="--pic:url('${image(id,panel+1)}');--x:${x};--y:${y}"></i>`;
}

export function sceneArt({book,lang,id,page}) {
  const scene = book.pages[page-1];
  const [x,y,kind,prop,en,it,he] = finds[id][page-1];
  const actors = faces[id][page-1].map((pos,actor)=>!pos?'':`
    <button class="dt-face" data-line="${speakerAt(scene,actor)}" aria-label="לשמוע את ${book.names[actor]} בציור"
      style="left:${pos[0]}%;top:${pos[1]}%"></button>`).join('');
  return `<div class="dt-frame" style="--scene:url('${image(id,page)}')" data-kind="${kind}">
    <div class="dt-square" style="--x:${x}%;--y:${y}%">
      <img src="${image(id,page)}" alt="${scene.alt.replaceAll('"','&quot;')}" fetchpriority="high" draggable="false">
      ${actors}
      <button data-find aria-expanded="false" aria-label="${label[kind]}">
        <svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 1 Q24 18 43 22 Q24 25 22 43 Q18 25 1 22 Q18 18 22 1Z" fill="#ffdf67" stroke="#382249" stroke-width="2"/><path d="M22 11 25 19 32 22 24 24 22 33 19 25 12 22 20 19Z" fill="white"/></svg>
      </button>
      <div class="dt-lens" aria-hidden="true">${kind==='peek' && prop==='heart'
        ? '<div class="dt-pocket">'+propIcon('berry')+propIcon('ribbon')+'</div>':''}<i>${propIcon(prop)}</i></div>
    </div>
    <div class="dt-find-note" ${y>51?"data-above":""} dir="rtl" hidden>
      <button data-dismiss aria-label="חזרה לציור">×</button>
      <button data-repeat aria-label="לשמוע שוב" dir="ltr"><svg class="dt-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4 21 12 6 20Z"/></svg><bdi lang="${lang}">${lang==='it'?it:en}</bdi></button>
      <button data-meaning aria-expanded="false" aria-label="פירוש בעברית">?</button>
      <span hidden>${he}</span>
    </div>
  </div>`;
}

// All coordinates are relative to the visible art, never the blurred margins.
// The inline lens has no effect on bookmarks or the reader's page position.
export function bindArt(wrap,{lang,id,page},events) {
  const art = wrap.querySelector('.dt-frame');
  const square = art.querySelector('.dt-square');
  const note = art.querySelector('.dt-find-note');
  const button = art.querySelector('[data-find]');
  const meaning = art.querySelector('[data-meaning]');
  function reset() {
    if (note.hidden) return;
    note.hidden = true;
    art.classList.remove('dt-found');
    note.lastElementChild.hidden = true;
    meaning.setAttribute('aria-expanded','false');
    button.setAttribute('aria-expanded','false');
    window.AstroVoice.stop();
  }
  function perform() {
    window.AstroVoice.stop();
    note.hidden = false;
    art.classList.add('dt-found');
    button.setAttribute('aria-expanded','true');
    for (const animation of square.querySelector('.dt-lens').getAnimations({subtree:true})) {
      animation.currentTime = 0;
    }
    playSecret(lang,id,page);
  }
  function dismiss() {
    if (note.contains(document.activeElement)) button.focus({preventScroll:true});
    reset();
  }
  art.addEventListener('click',e=>{
    const action = e.target.closest('button');
    if (id==='frame' && note.hidden && !action) {
      const box = square.getBoundingClientRect();
      const y = (e.clientY-box.top)/box.height;
      if (y<1/3 || y>2/3) {
        square.querySelector('[data-line="'+(y<1/3?0:1)+'"]').click();
        return;
      }
    }
    if (action === meaning) {
      const text = note.lastElementChild;
      text.hidden = !text.hidden;
      meaning.setAttribute('aria-expanded',String(!text.hidden));
    } else if (action?.matches('[data-repeat]')) perform();
    else if (action?.matches('[data-line]')) reset();
    else if (action?.matches('[data-dismiss]') || !note.hidden && !note.contains(e.target)) dismiss();
    else if (note.hidden) perform();
  },events);
  window.addEventListener('keydown',e=>{
    if (e.key==='Escape' && !note.hidden && !document.querySelector('dialog[open]')) dismiss();
  },events);
  return reset;
}
