// One open book: its page, the performance of the two characters, and the
// sheets for words, pages, roles and speaking practice.
import { image, labels } from './dialogue-catalog.js';
import { address, expectStory, parseStory, phraseSlot, speakerAt, wordsFor } from './dialogue-stories.js';
import { getBookmark, markPage, resumePage, togglePhrase } from './dialogue-progress.js';
import { bindArt } from './dialogue-find.js';
import { dialogueTrack, pronounce, silentTrack } from './dialogue-player.js';
import { icon } from './dialogue-markup.js';
import { endSheet, exploreSheet, guessNote, guessSheet, indexSheet, phraseSheet, reader, savedSheet, settingsSheet,
  wordSheet } from './dialogue-view.js';

const quietSessions = new Map();
function preference(scope, value) {
  const key = 'dialogue-quiet.' + scope;
  if (value !== undefined) {
    quietSessions.set(key,value);
    try { sessionStorage.setItem(key, String(value)); } catch {}
  }
  try { return sessionStorage.getItem(key) === 'true'; }
  catch { return !!quietSessions.get(key); }
}
let speaking;
const studio = () => speaking ??= import('./dialogue-studio.js').catch(error => {
  speaking = null;
  throw error;
});

export function mountReader(root,parts,{previous,turn}) {
  const info = parseStory(parts);
  const {lang,id,book} = info;
  // An address without a page means "this story": open it where she stopped.
  if (parts[2] === undefined) info.page = resumePage(lang,id);
  const {page} = info;
  const voice = window.AstroVoice;
  const scene = book.pages[page-1];
  const scope = window.AstroAccounts.scope();
  const here = address(lang,id,page);
  const shared = previous?.scope === scope && previous.to === location.hash && previous.id === id;
  const prefs = shared ? previous.prefs : {slow:false,role:2,continuous:false,quiet:preference(scope)};
  const other = Object.keys(labels).find(key => key !== lang);
  let chapter = Math.floor((page-1)/8);
  let endPractice, chosen;
  const wrap = document.createElement('article');
  const $ = selector => wrap.querySelector(selector);
  let sheet, resume, drag, resize, selected, sample, hush, cue;
  let favorites, position;
  const end = page === book.pages.length;
  const speechId = 'dialogue-' + lang + '-' + id + '-' + page;
  const ctrl = new AbortController();
  const events = {signal:ctrl.signal};
  document.title = 'משחוק · ' + book.he;
  root.classList.add('dt-host');
  root.replaceChildren(wrap);
  wrap.className = 'dt dt-reader';
  wrap.dataset.book = id;
  wrap.innerHTML = reader(info);
  const resetArt = bindArt(wrap,info,events);
  markPage(lang,id,page);
  showSettings();
  voice.setNarration({id:speechId,speaker:'pip',perform:performanceFor()});
  // Following is already scheduled by setNarration. A reader who turned
  // that off can still explicitly request continuous listening. Her part in
  // a silent performance goes on to the next page in the same way.
  if (shared && voice.muted && prefs.role !== 2) cue = setTimeout(() => perform(),500);
  else if (shared && previous.play && !voice.follow && !voice.muted) voice.play();
  if (!end && !navigator.connection?.saveData) new Image().src = image(id,page+1);

  function setMeter() {
    const play = $('[data-play]');
    const busy = voice.active || !!hush;
    const title = resume ? 'אמרתי, נמשיך' : busy ? 'לעצור' : prefs.role !== 2 ? 'לשחק' :
      voice.muted ? 'להפעיל קול' : prefs.continuous ? 'לשמוע ברצף' : 'לשמוע';
    // A word highlight can arrive between touch-down and release. Leave
    // the button being tapped intact unless the action actually changed.
    if (play.getAttribute('aria-label') !== title) {
      play.innerHTML = icon(busy && !resume?'stop':'play') + '<span>' + title + '</span>';
      play.setAttribute('aria-label',title);
    }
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
    wrap.classList.toggle('dt-quiet',prefs.quiet);
    wrap.classList.toggle('dt-slow', prefs.slow);
    wrap.classList.toggle('dt-cast', prefs.role !== 2);
    setMeter();
  }
  function stage(slot,word,callback) {
    resume = callback;
    if(id==='frame') wrap.dataset.panel = ({0:'first','-2':'beat',1:'last'})[slot] || '';
    for (const bubble of wrap.querySelectorAll('[data-slot]')) {
      const current = +bubble.dataset.slot === slot;
      bubble.classList.toggle('dt-speaking',current);
      bubble.classList.toggle('dt-yours',current && !!resume);
      bubble.querySelectorAll('.dt-token').forEach((el,i)=>el.classList.toggle('dt-lit',current && word===i));
    }
    setMeter();
  }
  function cast(only) {
    return {
      lang,id,page,stage,pace:prefs.slow?0.78:1,slots:only===undefined?[0,1]:[only],
      role:only===undefined?[0,1].find(slot=>speakerAt(scene,slot)===prefs.role):undefined,
    };
  }
  function goesOn(only) {
    return only===undefined && prefs.continuous && !end && !sheet && !document.hidden;
  }
  function performanceFor(only) {
    return (audio,done,blocked) => dialogueTrack({...cast(only),complete:goesOn(only) ? () => {
      if (!voice.muted && goesOn(only)) go(page+1,!voice.follow);
      else done();
    } : null})(audio,done,blocked);
  }
  function silently(only) {
    halt();
    // The last line of a performance can end inside this call.
    hush = () => {};
    const stop = silentTrack({...cast(only),done() {
      hush = null;
      setMeter();
      if (goesOn(only)) cue = setTimeout(() => go(page+1),950);
    }});
    if (hush) hush = stop;
    setMeter();
  }
  function halt() {
    clearTimeout(cue);
    const stop = hush;
    hush = null;
    stop?.();
    voice.stop();
    if (stop) setMeter();
  }
  // Reading along needs no sound, so a tap on a character never turns it on.
  // Only a button that says so does that.
  function perform(slot) {
    if (voice.muted && (slot !== undefined || prefs.role !== 2)) return silently(slot);
    if (voice.muted) {
      voice.enableSound();
      if (voice.muted) return;
    }
    halt();
    voice.play(false,{id:speechId,speaker:'pip',perform:performanceFor(slot)});
  }
  function go(n,play=false,nextLang=lang) {
    const to = address(nextLang,id,n);
    if (to === here) { close(); return; }
    turn({scope, to, id, prefs, play});
    location.hash = to;
  }
  function close() {
    if (!sheet) return;
    endPractice?.();
    endPractice = null;
    const old = sheet;
    sheet = null;
    halt();
    resize?.disconnect();
    selected?.removeAttribute('aria-expanded');
    old.close();
    old.remove();
    selected?.focus({preventScroll:true});
    selected = null;
  }
  function show(button,title,inside,kind='') {
    close();
    resetArt();
    halt();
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
  function practise(button,word,useSample) {
    // The browser lets sound out only from inside a tap. Open the player now,
    // since the rest of the practice may still be on its way.
    const Audio = window.AudioContext || window.webkitAudioContext;
    let player;
    try {
      player = Audio && !voice.muted ? new Audio() : undefined;
      player?.resume().catch(() => {});
    } catch {}
    show(button,'תורי לדבר','<p role="status">מכינים את הבמה…</p>','dt-studio');
    const open = sheet;
    let begun = false;
    endPractice = () => { if (!begun) player?.close().catch(() => {}); };
    const part = [0,1].find(i=>speakerAt(scene,i)===prefs.role && (!book.mixed || scene.targets[i]));
    studio().then(({practice}) => {
      if (sheet !== open) return;
      begun = true;
      function change(slot) {
        endPractice();
        endPractice = practice(sheet,info,{quiet:stayQuiet,change,slot});
      }
      endPractice = practice(sheet,info,{word,quiet:stayQuiet,change,player,slot:useSample?sample:part});
    }).catch(error => {
      if (sheet !== open) return;
      console.error('Speaking practice did not load',error);
      sheet.querySelector('[role=status]').textContent = 'התרגול לא נטען. בדקי את החיבור, סגרי ונסי שוב.';
    });
  }
  function stayQuiet() {
    prefs.quiet = preference(scope,true);
    prefs.role = 2;
    close();
    showSettings();
    $('[data-explore]').focus({preventScroll:true});
    if (!voice.muted) voice.play(false,{speaker:'pip',id:'dialogue-quiet'});
  }

  function onClick(event) {
    if (event.target === sheet) {
      const b = sheet.getBoundingClientRect();
      if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) close();
      return;
    }
    const button = event.target.closest('button,a');
    if (!button) return;
    const data = button.dataset;
    if (button.matches('[data-line]') || 'play' in data && !voice.active) resetArt();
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
      else if (voice.active || hush) halt();
      else perform();
    } else if ('line' in data) perform(+data.line);
    else if ('word' in data) {
      const [slot,i] = data.word.split('-').map(Number);
      sample = slot;
      chosen = wordsFor(scene.lines[slot])[i];
      show(button, 'המילה בשיחה', wordSheet(lang,chosen,scene.lines[slot]), 'dt-tip');
      if (!voice.muted) pronounce(lang,chosen.word);
    } else if ('isolated' in data) pronounce(lang,chosen.word);
    else if ('explore' in data) {
      show(button,'שפה ומשחקים',exploreSheet(info),'dt-explore');
      expectStory(other,id);
      if (!prefs.quiet && !navigator.connection?.saveData) studio().catch(() => {});
    } else if ('end' in data) show(button,'סוף הסיפור',endSheet(info),'dt-end');
    else if ('guess' in data) {
      // Mixed stories may have one line entirely in Hebrew. Always play a
      // line containing the expression the reader just encountered.
      const slots = [0,1].filter(i=>!book.mixed || scene.targets[i]);
      sample = slots[Math.floor(Math.random()*slots.length)];
      show(selected,'של מי השורה?',guessSheet(info,sample),'dt-guess');
      if (!voice.muted) perform(sample);
    } else if ('pick' in data) {
      const right = speakerAt(scene,sample)===+data.pick;
      sheet.querySelector('[role=status]').innerHTML = guessNote(info,sample,+data.pick);
      if (right) {
        sheet.querySelectorAll('[data-pick]').forEach(el=>el.disabled=true);
        button.classList.add('dt-match');
        const back = sheet.querySelector('[data-return]');
        back.hidden = false;
        back.focus({preventScroll:true});
      } else {
        button.disabled = true;
        sheet.querySelector('[data-pick]:enabled').focus({preventScroll:true});
      }
    } else if ('return' in data) {
      close();
      const source = $('[data-slot="'+sample+'"] .dt-speaker');
      source.focus({preventScroll:true});
      perform(sample);
    } else if ('phrase' in data) {
      sample = phraseSlot(scene);
      show(selected,'איך משתמשים בביטוי?',phraseSheet(info),'dt-note');
    } else if ('save' in data) {
      const saved = togglePhrase(lang,id,page).saved.includes(page);
      button.setAttribute('aria-pressed', String(saved));
      button.innerHTML = icon('heart') + (saved?' שמור':' לשמור');
    } else if ('sample' in data) perform(sample);
    else if ('studio' in data && !prefs.quiet) {
      const word = data.studio==='word' ? chosen : null;
      practise(selected || button,word,!!word || !!button.closest('.dt-note'));
    }
    else if ('pages' in data) show(selected || button,'עמודים וביטויים',indexSheet(info,chapter),'dt-directory');
    else if ('chapter' in data) {
      chapter = +data.chapter;
      sheet.querySelector('section').innerHTML = indexSheet(info,chapter);
      sheet.querySelector('[data-chapter="'+chapter+'"]').focus({preventScroll:true});
    }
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
    else if ('config' in data) show(selected,'קול ותפקידים',settingsSheet(info,prefs,voice.muted),'dt-options');
    else if ('coach' in data) voice.play(false,{speaker:'pip',id:'dialogue-explore'});
    else if ('option' in data) {
      halt();
      if (data.option.startsWith('role-')) prefs.role = +data.option.at(-1);
      else prefs[data.option] = !prefs[data.option];
      if (data.option==='quiet') {
        preference(scope,prefs.quiet);
        if (prefs.quiet) prefs.role = 2;
      }
      refreshOptions('[data-option="'+data.option+'"]');
      showSettings();
    } else if ('apply' in data) {close();perform();}
  }
  function refreshOptions(focus) {
    sheet.querySelector('section').innerHTML = settingsSheet(info,prefs,voice.muted);
    if (focus) sheet.querySelector(focus).focus({preventScroll:true});
  }
  wrap.addEventListener('click',onClick,events);
  window.addEventListener('academy-voice-change',() => {
    // Turning the sound on ends a silent performance instead of doubling it.
    if (hush && !voice.muted) halt();
    setMeter();
  },events);
  window.addEventListener('academy-audio-mute',() => {
    if (sheet?.classList.contains('dt-options')) { refreshOptions(); setMeter(); }
  },events);
  document.addEventListener('visibilitychange',() => { if (document.hidden && hush) halt(); },events);
  window.addEventListener('keydown',e=>{
    if (sheet || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey ||
        document.querySelector('dialog[open]') || e.target.closest?.('academy-header,input,select,textarea')) return;
    if (e.key==='ArrowLeft' && !end) go(page+1);
    if (e.key==='ArrowRight' && page>1) go(page-1);
  },events);
  const art = $('.dt-frame');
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
  function dispose() {
    ctrl.abort();
    close();
    halt();
    root.classList.remove('dt-host');
  }
  dispose.refreshProgress = () => {
    if (!sheet?.classList.contains('dt-directory')) return;
    const n = document.activeElement?.dataset.jump;
    sheet.querySelector('section').innerHTML = indexSheet(info,chapter);
    setMeter();
    if (n) sheet.querySelector('[data-jump="'+n+'"]')?.focus({preventScroll:true});
  };
  return dispose;
}
