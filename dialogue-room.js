import { address, parseStory, phraseSlot, speakerAt, wordsFor } from './dialogue-books.js';
import { getBookmark, markPage, togglePhrase } from './dialogue-progress.js';
import { dialogueTrack, pronounce } from './dialogue-player.js';
import { icon, shelf, reader, indexSheet, savedSheet, settingsSheet, wordSheet, phraseSheet } from './dialogue-view.js';

// Continue only a deliberate page turn within the same account and story.
// A deep link or an unrelated navigation never starts a listening session.
let continuation;
const defaults = () => ({slow:false, role:2, continuous:false, he:true});
export function mountComics(root,parts) {
  const info = parseStory(parts);
  const {lang,id,book,page} = info;
  const voice = window.AstroVoice;
  const scene = book?.pages[page-1];
  const scope = window.AstroAccounts.scope();
  const previous = continuation;
  continuation = null;
  const shared = previous?.scope === scope && previous.to === location.hash && previous.id === id;
  const prefs = shared ? previous.prefs : defaults();
  const wrap = document.createElement('article');
  const $ = selector => wrap.querySelector(selector);
  let sheet, resume, drag, resize, selected, sample;
  let favorites, position;
  const end = page === book?.pages.length;
  const speechId = 'dialogue-' + lang + '-' + id + '-' + page;
  const ctrl = new AbortController();
  const events = {signal:ctrl.signal};
  document.title = 'משחוק · ' + (book?.he || 'קומיקס מדבר');
  root.classList.add('dt-host');
  root.replaceChildren(wrap);
  if (!book) {
    wrap.className = 'dt dt-library';
    wrap.innerHTML = shelf(lang);
    voice.setNarration({id:'dialogue-shelf',speaker:'pip'});
  } else {
    wrap.className = 'dt dt-reader';
    wrap.dataset.book = id;
    wrap.innerHTML = reader(info);
    markPage(lang,id,page);
    showSettings();
    voice.setNarration({id:speechId,speaker:'pip',perform:performanceFor()});
    if (shared && previous.play && !voice.muted) voice.play();
  }

  function setMeter() {
    if (!book) return;
    const play = $('[data-play]');
    const title = resume ? 'אמרתי, נמשיך' : voice.active ? 'לעצור' : voice.muted ? 'להפעיל קול' :
      prefs.role !== 2 ? 'לשחק' : prefs.continuous ? 'לשמוע ברצף' : 'לשמוע';
    play.innerHTML = icon(voice.active && !resume?'stop':'play') + '<span>' + title + '</span>';
    play.setAttribute('aria-label',title);
    if (sheet) {
      sheet.querySelectorAll('[data-sample],[data-isolated],[data-coach],[data-recall]').forEach(btn => {
        btn.disabled = voice.muted;
      });
      const sound = sheet.querySelector('[data-sound]');
      sound.hidden = !voice.active && !voice.muted;
      sound.innerHTML = voice.muted ? 'להפעיל קול' : icon('stop');
      sound.setAttribute('aria-label',voice.muted ? 'להפעיל קול' : 'לעצור');
    }
  }
  function showSettings() {
    wrap.classList.toggle('dt-no-he', !prefs.he);
    wrap.classList.toggle('dt-slow', prefs.slow);
    wrap.classList.toggle('dt-cast', prefs.role !== 2);
    setMeter();
  }
  function stage(slot,word,callback) {
    resume = callback;
    for (const bubble of wrap.querySelectorAll('[data-slot]')) {
      const current = +bubble.dataset.slot === slot;
      bubble.classList.toggle('dt-speaking',current);
      bubble.classList.toggle('dt-yours',current && !!resume);
      bubble.querySelectorAll('.dt-token').forEach((el,i)=>el.classList.toggle('dt-lit',current && word===i));
    }
    setMeter();
  }
  function performanceFor(only) {
    return (audio,done) => {
      const part = [0,1].find(slot=>speakerAt(scene,slot)===prefs.role);
      return dialogueTrack({
        lang,id,page,slots:only===undefined?[0,1]:[only],stage,
        role:only===undefined?part:undefined,pace:prefs.slow?0.78:1,
        complete: only===undefined && prefs.continuous && !end && !sheet ? () => {
          if (!document.hidden && !voice.muted && !sheet) go(page+1,true);
          else done();
        } : null
      })(audio,done);
    };
  }
  function go(n,play=false,nextLang=lang) {
    const to = address(nextLang,id,n);
    if (to === location.hash) { close(); return; }
    continuation = {scope, to, id, prefs, play};
    location.hash = to;
  }
  function speak(slot) {
    if (voice.muted) {
      voice.enableSound();
      if (voice.muted) return;
    }
    voice.play(false,{id:speechId,speaker:'pip',perform:performanceFor(slot)});
  }
  function close() {
    if (!sheet) return;
    const old = sheet;
    sheet = null;
    voice.stop();
    resize?.disconnect();
    selected?.removeAttribute('aria-expanded');
    old.close();
    old.remove();
    selected?.focus({preventScroll:true});
    selected = null;
  }
  function show(button,title,inside,kind='') {
    close();
    voice.stop();
    selected = button;
    selected.setAttribute('aria-expanded','true');
    sheet = document.createElement('dialog');
    sheet.className = 'dt-sheet ' + kind;
    sheet.setAttribute('aria-label',title);
    sheet.innerHTML = `<header><h2>${title}</h2>
      <button data-sound hidden></button>
      <button data-close aria-label="סגירה">${icon('close')}</button></header>
      <section>${inside}</section>`;
    sheet.addEventListener('cancel',e=>{e.preventDefault();close()});
    wrap.append(sheet);
    setMeter();
    sheet.showModal();
    if(kind === 'dt-tip') {
      function place() {
        if (!sheet || selected!==button) return;
        const r = button.getBoundingClientRect();
        const {width,height} = sheet.getBoundingClientRect();
        const x = Math.max(8, Math.min(innerWidth-width-8, r.left+r.width/2-width/2));
        const above = r.top >= height+16;
        const below = innerHeight-r.bottom >= height+16;
        const y = above ? r.top-height-12 : below ? r.bottom+12 : (innerHeight-height)/2;
        sheet.style.left = x+'px';
        sheet.style.top = y+'px';
        sheet.style.setProperty('--tip-x',Math.max(20,Math.min(width-20,r.left+r.width/2-x))+'px');
        sheet.dataset.anchor = above ? 'above' : below ? 'below' : 'center';
      }
      resize = new ResizeObserver(place);
      resize.observe(button);
      resize.observe(wrap);
      resize.observe(sheet);
      place();
    }
  }

  function onClick(event) {
    if (event.target === sheet) {
      const b = sheet.getBoundingClientRect();
      if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) close();
      return;
    }
    const button = event.target.closest('button,a');
    if (!button || !scene) return;
    const data = button.dataset;
    if (button.tagName === 'A') {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const [,code,target,n] = button.hash.split('/');
      if (target === id) {
        event.preventDefault();
        go(+n,false,code);
      }
    } else if ('close' in data) close();
    else if ('sound' in data) {
      if (voice.muted) voice.enableSound();
      voice.stop();
    }
    else if ('play' in data) {
      if (resume) {const next = resume; stage(-1); next();}
      else if (voice.active) voice.stop();
      else speak();
    } else if ('line' in data) speak(+data.line);
    else if ('word' in data) {
      const [slot,i] = data.word.split('-').map(Number);
      sample = slot;
      const entry = wordsFor(scene.lines[slot])[i];
      show(button, 'המילה בשיחה', wordSheet(lang,entry,scene.lines[slot]), 'dt-tip');
      if (!voice.muted) pronounce(lang,entry.word);
    } else if ('isolated' in data) pronounce(lang,selected.textContent);
    else if ('phrase' in data) {
      sample = phraseSlot(scene);
      show(button,'איך משתמשים בביטוי?',phraseSheet(info),'dt-note');
    } else if ('save' in data) {
      const saved = togglePhrase(lang,id,page).saved.includes(page);
      button.setAttribute('aria-pressed', String(saved));
      button.innerHTML = icon('heart') + (saved?' שמור':' לשמור');
    } else if ('sample' in data) speak(sample);
    else if ('enlarge' in data) show(button,book.he,button.querySelector('img').outerHTML,'dt-art');
    else if ('pages' in data) show(selected || button,'עמודים וביטויים',indexSheet(info),'dt-directory');
    else if ('saved' in data || 'more' in data) {
      if ('saved' in data) {
        favorites = getBookmark(lang,id).saved;
        position = 0;
      } else position = (position+1)%favorites.length;
      if (favorites.length) show(selected,'הביטויים שלי',savedSheet(info,favorites,position),'dt-note');
    } else if ('recall' in data) {
      const n = +data.recall;
      voice.play(false,{id:speechId,speaker:'pip',perform:dialogueTrack({
        lang,id,page:n,slots:[phraseSlot(book.pages[n-1])],pace:prefs.slow?0.78:1,stage:()=>{}
      })});
    }
    else if ('config' in data) show(button,'האזנה ותרגום',settingsSheet(info,prefs),'dt-options');
    else if ('coach' in data) voice.play(false,{speaker:'pip',id:'dialogue-guide'});
    else if ('option' in data) {
      voice.stop();
      if (data.option.startsWith('role-')) prefs.role = +data.option.at(-1);
      else prefs[data.option] = !prefs[data.option];
      sheet.querySelector('section').innerHTML = settingsSheet(info,prefs);
      sheet.querySelector('[data-option="'+data.option+'"]').focus({preventScroll:true});
      showSettings();
    } else if ('apply' in data) {close();speak();}
  }
  if (scene) {
    wrap.addEventListener('click',onClick,events);
    window.addEventListener('academy-voice-change',setMeter,events);
    window.addEventListener('keydown',e=>{
      if (sheet || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey ||
          document.querySelector('dialog[open]') || e.target.closest?.('academy-header,input,select,textarea')) return;
      if (e.key==='ArrowLeft' && !end) go(page+1);
      if (e.key==='ArrowRight' && page>1) go(page-1);
    },events);
    const art = $('[data-enlarge]');
    art.addEventListener('touchstart',e=>{drag=e.touches.length===1 ? e.touches[0] : null},{passive:true});
    art.addEventListener('touchend',e=>{
      if (!drag) return;
      const dx = e.changedTouches[0].clientX - drag.clientX;
      const dy = e.changedTouches[0].clientY - drag.clientY;
      drag = null;
      if (Math.abs(dx)>Math.max(55,2*Math.abs(dy))) {
        if (dx>0 && !end) go(page+1);
        if (dx<0 && page>1) go(page-1);
      }
    },{passive:true});
  }
  function dispose() {
    ctrl.abort();
    close();
    voice.stop();
    root.classList.remove('dt-host');
  }
  dispose.refreshProgress = () => {
    if (!book) {
      const focus = document.activeElement?.dataset.book;
      wrap.innerHTML = shelf(lang);
      if (focus) $('[data-book="'+focus+'"]')?.focus({preventScroll:true});
    } else if (sheet?.classList.contains('dt-directory')) {
      const n = document.activeElement?.dataset.jump;
      sheet.querySelector('section').innerHTML = indexSheet(info);
      setMeter();
      if (n) sheet.querySelector('[data-jump="'+n+'"]')?.focus({preventScroll:true});
    }
  };
  return dispose;
}
