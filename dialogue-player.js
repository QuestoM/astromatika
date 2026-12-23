import { books, timings, words } from './dialogue-stories.js';

export const clip = (lang,id,page,slot) => './assets/dialogue/'+id+'/'+lang+'/'+String(page).padStart(2,'0')+'-'+slot+'.mp3';

// The header and the speech bubbles use a single transport. Changing a page,
// closing a sheet, muting or hiding the tab cancels the entire performance.
export function dialogueTrack({lang, id, page, slots, role, pace, stage, complete}) {
  return (audio, done, blocked) => {
    const beats = timings[lang + '-' + id][page - 1];
    let frame, pause, watchdog, cancelled = false;
    let index = 0;
    function fail(err) {
      if (cancelled) return;
      if (err?.name === 'NotAllowedError' && blocked) return blocked();
      done(err?.name === 'NotAllowedError'
        ? 'כדי להתחיל לחצי על כפתור הניגון.'
        : 'הקול לא נטען. אפשר להמשיך לקרוא ולנסות שוב.');
    }
    function advance() {
      if (cancelled) return;
      clearTimeout(watchdog);
      cancelAnimationFrame(frame);
      if (index === slots.length) {
        stage(-1);
        if (complete) pause = setTimeout(complete, 950);
        else done();
        return;
      }
      const slot = slots[index++];
      if (slot === role) {
        // Wait as long as the reader needs. Nothing accesses the microphone.
        stage(slot, -1, advance);
        return;
      }
      let previous = -2, painted = -1;
      function follow() {
        if (cancelled) return;
        const t = audio.currentTime;
        const word = beats[slot].findIndex(([a,b]) => t >= a && t < b);
        if (id === 'frame' && word === painted + 2 && t - beats[slot][painted + 1][1] < .16) {
          // A busy frame may span an entire short article. Give it one
          // paint without shifting the audio clock or replaying on seek.
          previous = ++painted;
          stage(slot, previous);
          frame = requestAnimationFrame(follow);
          return;
        }
        if (word !== previous) stage(slot, word);
        if (word >= 0) painted = word;
        previous = word;
        frame = requestAnimationFrame(follow);
      }
      audio.onplaying = () => {
        if (cancelled) return;
        clearTimeout(watchdog);
        cancelAnimationFrame(frame);
        follow();
      };
      audio.onended = () => {
        if (cancelled) return;
        cancelAnimationFrame(frame);
        // A little silence to read the middle panel before the punchline.
        const panel = id==='frame' && index < slots.length;
        stage(panel ? -2 : -1);
        pause = setTimeout(advance, panel ? 900/pace : index < slots.length ? 360 : 0);
      };
      audio.onerror = fail;
      audio.src = clip(lang,id,page,slot);
      audio.playbackRate = pace;
      audio.preservesPitch = true;
      watchdog = setTimeout(fail, 10000);
      audio.play().catch(fail);
    }
    advance();
    return () => {
      cancelled = true;
      clearTimeout(watchdog);
      clearTimeout(pause);
      cancelAnimationFrame(frame);
      audio.onplaying = audio.onerror = audio.onended = null;
      audio.pause();
      audio.playbackRate = 1;
      stage(-1);
    };
  };
}

// The same performance with the sound off. Every line stays lit for as long as
// its recording lasts, or for as long as it takes to read, word after word.
export function silentTrack({lang, id, page, slots, role, pace, stage, done}) {
  const {lines} = books[lang][id].pages[page - 1];
  const beats = timings[lang + '-' + id][page - 1];
  let timers = [], index = 0;
  const later = (seconds, action) => timers.push(setTimeout(action, 1000 * seconds / pace));
  function advance() {
    timers.forEach(clearTimeout);
    timers = [];
    if (index === slots.length) {
      stage(-1);
      return done();
    }
    const slot = slots[index++];
    if (slot === role) return stage(slot, -1, advance);
    stage(slot, -1);
    beats[slot].forEach(([start], word) => later(start, () => stage(slot, word)));
    const length = Math.max(beats[slot].at(-1)?.[1] || 0, lines[slot][0].length * .06) + .5;
    later(length, () => {
      if (index === slots.length) return advance();
      stage(id === 'frame' ? -2 : -1);
      later(id === 'frame' ? .9 : .36, advance);
    });
  }
  advance();
  return () => {
    timers.forEach(clearTimeout);
    stage(-1);
  };
}

export function segment(lang, word) {
  const key = word.toLowerCase().replaceAll('’',"'");
  const [pack, start, end] = words[lang][key];
  return ['./assets/dialogue/words/' + pack + '.mp3', start, end];
}
export function pronounce(lang, word) {
  return window.AstroVoice.playExcerpt(...segment(lang,word));
}
export function playSecret(lang,id,page) {
  const voice = window.AstroVoice;
  if (voice.muted) return;
  voice.play(false,{id:'dialogue-find-'+lang+'-'+id+'-'+page,speaker:'pip',perform(audio,done) {
    let cancelled = false;
    const fail = () => { if (!cancelled) done('הצליל לא נטען. נסי שוב.'); };
    audio.onended = () => done();
    audio.onerror = fail;
    audio.src = clip(lang,id,page,'spot');
    audio.play().catch(fail);
    return () => {
      cancelled = true;
      audio.onerror = audio.onended = null;
      audio.pause();
    };
  }});
}
