import timings from './dialogue-times.js';
import vocabulary from './dialogue-words.js';

// The header and the speech bubbles use a single transport. Changing a page,
// closing a sheet, muting or hiding the tab cancels the entire performance.
export function dialogueTrack({lang, id, page, slots, role, pace, stage, complete}) {
  return (audio, done) => {
    const beats = timings[lang + '-' + id][page - 1];
    let frame, pause, watchdog, cancelled = false;
    let index = 0;
    function fail(err) {
      if (!cancelled) done(err?.name === 'NotAllowedError'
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
      let previous = -2;
      function follow() {
        if (cancelled) return;
        const t = audio.currentTime;
        const word = beats[slot].findIndex(([a,b]) => t >= a && t < b);
        if (word !== previous) stage(slot, word);
        previous = word;
        frame = requestAnimationFrame(follow);
      }
      audio.onplaying = () => {
        clearTimeout(watchdog);
        cancelAnimationFrame(frame);
        follow();
      };
      audio.onended = () => {
        cancelAnimationFrame(frame);
        stage(-1);
        pause = setTimeout(advance, index < slots.length ? 360 : 0);
      };
      audio.onerror = fail;
      audio.src = `./assets/dialogue/${id}/${lang}/${String(page).padStart(2,'0')}-${slot}.mp3`;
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

export function pronounce(lang, word) {
  const key = word.toLowerCase().replaceAll('’',"'");
  const [pack, start, end] = vocabulary[lang][key];
  return window.AstroVoice.playExcerpt('./assets/dialogue/words/' + pack + '.mp3', start, end);
}
