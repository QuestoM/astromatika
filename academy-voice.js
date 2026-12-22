// One player across the academy, including the controls inside native modal dialogs.
(() => {
  const crew = {
    kepler: 'פרופסור קפלר', roni: 'רוני', nitza: 'ניצה', lyra: 'לירה', luma: 'לומה', pip: 'פיפ',
  };
  const areas = { thinking: 'kepler', skills: 'roni', physics: 'nitza', astronomy: 'lyra', classroom: 'luma', english: 'pip', body:'nitza' };
  const encounterSounds = {
    'encounter-kepler': './assets/sounds/encounter-kepler.a27b0419f550fa24.mp3',
    'encounter-roni': './assets/sounds/encounter-roni.e6868469b20a27f9.mp3',
    'encounter-nitza': './assets/sounds/encounter-nitza.6b986c74641d3193.mp3',
    'encounter-lyra': './assets/sounds/encounter-lyra.4121a808a30aafc0.mp3',
    'encounter-luma': './assets/sounds/encounter-luma.377c9d40194860e5.mp3',
    'encounter-pip': './assets/sounds/encounter-pip.0e3fd4ab39abdb33.mp3',
  };
  const muteKey = 'astromatika.audio.muted.v1';
  const followKey = 'astromatika.audio.follow.v1';
  function stored(key) {
    const initial = key === followKey;
    try {
      const value = localStorage.getItem(key);
      return value === null ? initial : value === '1';
    } catch { return initial; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, value ? '1' : '0'); } catch {}
  }
  let muted = stored(muteKey), follow = stored(followKey), active = false, epoch = 0, timer;
  let page = { id: 'home', speaker: 'kepler' }, layers = new Map(), current = page;
  let notice = '', noticeOwner, utterance, asideSpeaker, stall, deviceOption, waitingForGesture = false;
  // Changing a number or showing feedback between two questions should not
  // repeat the same generic guidance. A fresh visit can hear it again.
  const heard = new Set();
  let activity;
  // Coalesce render bursts (for example, a route, then its restored exercise).
  // A hover preview, pointer drag and a scored typing run are not screen changes.
  const transitionDelay = 125;
  function shouldFollow() {
    return follow && !muted && !current.silent && current.auto !== false && !document.hidden;
  }
  function schedule() {
    clearTimeout(timer);
    timer = undefined;
    if (!shouldFollow()) return;
    const ticket = epoch;
    timer = setTimeout(() => {
      timer = undefined;
      const begin = () => { if (ticket === epoch && shouldFollow()) play(false, undefined, true); };
      // On a first visit the screen can be ready before the list of recordings.
      if (window.AstroVoiceReady && !known(current)) window.AstroVoiceReady.then(begin);
      else begin();
    }, transitionDelay);
  }
  const audio = new Audio();
  audio.preload = 'none';
  // Only a negative codec probe warrants browser advice. Download failures,
  // autoplay restrictions and missing device voices have separate fallbacks.
  const noMP3 = audio.canPlayType?.('audio/mpeg') === '';
  const playbackHelp = 'הדפדפן לא תומך בהקלטות. אפשר לעדכן אותו או לפתוח את משחוק בגרסה עדכנית של Chrome.';
  const known = context => context.perform || line(context.recordingId) || line(context.id);
  const line = (id) => Object.hasOwn(window.AstroVoiceLines || {}, id) ? window.AstroVoiceLines[id] : null;
  function changed() {
    if (!active) delete document.documentElement.dataset.comicSpeech;
    document.documentElement.dataset.voiceSpeaker = active ? asideSpeaker || current.speaker : '';
    window.dispatchEvent(new Event('academy-voice-change'));
  }
  // Marks are measured on the final recording. Use the audio clock, so a
  // slow download or a pause cannot move the cursor ahead of the voice.
  let optionTimer;
  function clearChoices() {
    clearTimeout(optionTimer);
    audio.ontimeupdate = null;
    window.AstroChoiceCursor?.clear();
  }
  function trackOptions(clip, id, token) {
    clearChoices();
    const times = clip?.marks;
    if (!Array.isArray(times) || !times.length) return;
    let previous = -1;
    const update = () => {
      if (epoch !== token || !active || muted) return;
      let i = -1;
      while (i+1 < times.length && audio.currentTime >= times[i+1]) i++;
      if (previous === i) return;
      previous = i;
      if (i === -1) window.AstroChoiceCursor?.clear();
      else window.AstroChoiceCursor?.mark(i,times.length,id);
    };
    audio.ontimeupdate = update;
    update();
  }
  // A voiced conversation uses the same player and interruption rules as a guide.
  let cancelPerformance;
  function stop() {
    deviceOption = undefined;
    noticeOwner = undefined;
    waitingForGesture = false;
    cancelPerformance?.();
    cancelPerformance = undefined;
    clearChoices();
    ++epoch;
    asideSpeaker = undefined;
    clearTimeout(timer);
    timer = undefined;
    clearTimeout(stall);
    audio.onplaying = audio.onended = audio.onerror = null;
    audio.pause();
    if (wordSource) {
      wordSource.onended = null;
      try { wordSource.stop(); } catch {}
      wordSource.disconnect();
      wordSource = null;
    }
    if (utterance) {
      utterance.onend = utterance.onerror = null;
      try { window.speechSynthesis?.cancel(); } catch {}
      utterance = null;
    }
    active = false;
    notice = '';
    changed();
  }
  function mute(value, persist = true) {
    muted = Boolean(value);
    if (persist) store(muteKey, muted);
    if (muted) { heard.clear(); stop(); }
    else if (persist && shouldFollow()) schedule();
    window.dispatchEvent(new CustomEvent('academy-audio-mute', { detail: { muted } }));
    changed();
  }
  function deviceVoice(english = false) {
    try {
      const voices = window.speechSynthesis?.getVoices().filter(v => (english ? /^en(-|_|$)/i : /^(he|iw)(-|_|$)/i).test(v.lang));
      return voices?.find(v => v.localService) || voices?.[0];
    } catch { return null; }
  }
  function finish(token, message = '') {
    if (epoch !== token) return;
    clearTimeout(stall);
    clearChoices();
    audio.onplaying = audio.onended = audio.onerror = null;
    active = false;
    utterance = null;
    // An explicit offer remains available after the recorded guide ends.
    if (message || !deviceOption) notice = message;
    changed();
  }
  // Use separate utterances for changing option sets. Some device voices
  // ignore punctuation, so the space before each new choice is deliberate.
  function comicSegment(id) {
    return id.endsWith('-pick') ? 'choices' : /-[ab]$/.test(id) ? 'outcome' : 'story';
  }
  function readOnDevice(text, token, id, english = false, done = () => finish(token)) {
    if (epoch !== token || muted || document.hidden) return;
    const label = /(אפשרות (?:ראשונה|שנייה|שלישית|רביעית|חמישית|שישית|שביעית|שמינית|תשיעית|עשירית|מספר \d+)\.)/gu;
    const parts = text.split(label);
    const count = (parts.length - 1) / 2;
    const turns = [];
    for (let j=0; j<parts.length; j++) {
      const part=parts[j].trim();
      if (!part) continue;
      if (j%2) {
        turns.push({text:part,index:(j-1)/2});
      } else {
        // iPhones before 16.4 reject a look-behind, so mark each break and split on the mark.
        const sentences=count ? part.replace(/([?!.])\s+(?=[A-Za-zא-ת])/gu,'$1\0').split('\0') : [part];
        for (const words of sentences) {
          const en=english || (count && /[A-Za-z]/.test(words) && !/[א-ת]/.test(words));
          turns.push({text:words,en});
        }
      }
    }
    const he=deviceVoice(), en=deviceVoice(true);
    const advance = () => {
      if (epoch !== token || muted || document.hidden) return;
      if (!turns.length) { done(); return; }
      const next = turns.shift(), voice = next.en ? en || he : he;
      if (!voice || !window.SpeechSynthesisUtterance) {
        finish(token,text);
        return;
      }
      try {
        if (next.index !== undefined) window.AstroChoiceCursor?.mark(next.index,count,id);
        utterance = new SpeechSynthesisUtterance(next.en ? next.text : (globalThis.AstroHebrewSpeech?.(next.text) ?? next.text));
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.rate = next.en ? .87 : .94;
        utterance.onend = () => {
          if (epoch !== token) return;
          utterance=null;
          if (!turns.length) done();
          else optionTimer=setTimeout(advance,turns[0].index !== undefined ? 430 : next.index !== undefined ? 220 : 110);
        };
        utterance.onerror = () => finish(token,text);
        active = true;
        changed();
        window.speechSynthesis.speak(utterance);
      } catch { finish(token,text); }
    };
    advance();
  }
  // The avatar always prefers a character recording. Only a separate,
  // clearly labelled action may speak a changing prompt on this device.
  // Use authored text supplied by the activity, never DOM or form values.
  function offerDevice(text, id, english = false) {
    if (!text || !window.SpeechSynthesisUtterance || !deviceVoice(english)) return false;
    deviceOption = { text, id, english };
    notice = /אפשרות ראשונה/u.test(text) ? 'לשמיעת האפשרויות לפי הסדר' : 'לשמיעת הטקסט המלא';
    return true;
  }
  function playDevice() {
    if (!deviceOption || muted || current.silent || document.hidden) return;
    const { text, id, english } = deviceOption;
    stop();
    readOnDevice(text, epoch, id, english);
  }
  function finishWord(token, spokenAfter) {
    if (epoch !== token || muted || document.hidden) return;
    if (spokenAfter) offerDevice(spokenAfter, current.id);
    finish(token);
  }
  // A first discovery can make one sound. Speech always has priority over it.
  function effect(id, narrateAfter = false) {
    if (noMP3 || !Object.hasOwn(encounterSounds, id) || !follow || muted || active || !audio.paused ||
        current.silent || document.hidden || document.documentElement.dataset.crewQuiet === 'true') return false;
    // Use the same player and cancellation token as narration. A new step,
    // dismissal or mute invalidates the queued explanation, even on a late error.
    const token = epoch;
    const resume = () => {
      if (narrateAfter && epoch === token && follow && !muted && !document.hidden && !current.silent) play(false, undefined, true);
    };
    audio.onended = audio.onerror = resume;
    audio.src = encounterSounds[id];
    audio.play()?.catch(resume);
    return true;
  }
  function tryAside(context) {
    if (!follow || muted || active || notice || (timer && shouldFollow()) || layers.size || current.silent || document.hidden || !line(context.id)?.src) return;
    play(false, context, true);
  }
  function play(guide = false, aside, automatic = false, control) {
    stop();
    if (muted || current.silent || document.hidden) return;
    const context = aside || current;
    asideSpeaker = aside?.speaker;
    noticeOwner = control;
    const token = epoch;
    const blocked = () => {
      if (epoch !== token) return;
      // A browser can require a gesture on a fresh visit or a direct link.
      // Keep only the current screen eligible. stop() clears this flag when
      // navigating, disabling follow, muting or starting another sound.
      stop();
      if (automatic && !aside && shouldFollow()) {
        waitingForGesture = true;
        changed();
      } else if (!automatic && !aside) finish(epoch, 'אפשר ללחוץ על הדמות כדי להתחיל להאזין.');
    };
    const requested = !automatic && !aside && !guide;
    if (context.perform && !guide) {
      if (requested) offerDevice(context.deviceText, context.id);
      active = true;
      changed();
      const done = message => {
        if (epoch !== token) return;
        cancelPerformance?.();
        cancelPerformance = undefined;
        finish(token, automatic ? '' : message);
      };
      cancelPerformance = context.perform(audio, done, blocked);
      return;
    }
    const exact = line(context.recordingId) || line(context.id);
    // A guide for this specific step can stand in for a generated question.
    // An area greeting can be played on its own page, never as a substitute.
    const fallback = !context.exactOnly && !/^(?:area-|home$|book$|passport$)|-welcome$/.test(context.guideId)
      && line(context.guideId);
    const playable = guide && fallback?.src ? fallback : exact?.src ? exact : fallback;
    if (automatic && (!playable?.src || (playable !== exact && heard.has(playable.src)))) return;
    const continuation = !guide && !aside && context.afterId && line(context.afterId);
    const english = (context.recordingId || context.id || '').startsWith('city-pip-');
    const dynamic = context.deviceText || (!exact?.src && context.text) || context.spokenAfter;
    const complete = () => finish(token);
    function unavailable(extraText) {
      if (!requested) return finish(token);
      const text = extraText || [context.deviceText || context.text || exact?.text,
        continuation?.text, context.spokenAfter].filter(Boolean).join(' ');
      offerDevice(text, extraText ? context.afterId : context.id, english);
      finish(token, noMP3 ? playbackHelp : playable?.src ? 'ההקלטה לא נטענה.' :
        deviceOption ? notice : 'אין הקלטה זמינה למסך הזה.');
    }
    if (!playable?.src || noMP3) return unavailable();
    if (requested) offerDevice(dynamic, context.id);
    active = true;
    changed();
    // A comic's two options belong to the current question only. If a child
    // has already picked one, stop() has invalidated this playback token.
    audio.onended = () => {
      if (epoch !== token || muted || !active) return;
      if (continuation?.src && !document.hidden) {
        clearChoices();
        audio.onended = complete;
        startRecording(continuation.src, continuation.backupSrc, continuation.text);
      } else complete();
    };
    function startRecording(src, backupSrc, extraText) {
      let handled = false;
      const started = () => {
        if (epoch !== token || handled || !active) return;
        clearTimeout(stall);
        if (!aside) heard.add(extraText ? continuation.src : playable.src);
        if (!guide) trackOptions(extraText ? continuation : playable, extraText ? context.afterId : context.id,token);
        if (!guide && !aside && context.id?.startsWith('comic-'))
          document.documentElement.dataset.comicSpeech = comicSegment(extraText ? context.afterId : context.id);
      };
      const failed = error => {
        if (handled || epoch !== token || utterance || !active) return;
        handled = true;
        clearTimeout(stall);
        clearChoices();
        audio.onplaying = audio.onerror = null;
        audio.pause();
        if (error?.name === 'NotAllowedError') blocked();
        else if (backupSrc) startRecording(backupSrc, undefined, extraText);
        else unavailable(extraText);
      };
      audio.onplaying = started;
      audio.onerror = () => failed();
      // Bound the wait for a stalled CDN. Once playing, a long explanation
      // can finish normally. The next screen and mute also invalidate this timer.
      stall = setTimeout(() => { if (!audio.currentTime) failed(); }, backupSrc ? 3400 : 8000);
      audio.src = src;
      audio.play()?.catch(failed);
    }
    startRecording(playable.src, playable.backupSrc);
  }
  // BufferSource.start takes an explicit duration, so adjacent words in a pack never play.
  let wordContext, wordSource;
  const wordBuffers = new Map();
  async function getWordBuffer(src) {
    if (!wordBuffers.has(src)) {
      const loading = fetch(src).then(response => {
        if (!response.ok) throw new Error('pronunciation pack');
        return response.arrayBuffer();
      }).then(bytes => wordContext.decodeAudioData(bytes)).catch(error => {
        wordBuffers.delete(src);
        throw error;
      });
      // Keep only a few decoded packs on small phones.
      if (wordBuffers.size >= 3) wordBuffers.delete(wordBuffers.keys().next().value);
      wordBuffers.set(src, loading);
    }
    return wordBuffers.get(src);
  }
  function playWordBuffer(buffer, start, end, token, spokenAfter) {
    if (epoch !== token || muted || document.hidden) return false;
    const duration = Math.min(buffer.duration, end) - start;
    if (!(duration > 0)) return false;
    const source = wordContext.createBufferSource();
    source.buffer = buffer;
    source.connect(wordContext.destination);
    source.onended = () => {
      source.disconnect();
      if (wordSource === source) wordSource = null;
      finishWord(token,spokenAfter);
    };
    try { source.start(0, start, duration); } catch {
      source.disconnect();
      return false;
    }
    wordSource = source;
    active = true;
    changed();
    return true;
  }
  async function playLocalEnglish(text, token, spokenAfter) {
    if (!wordContext || epoch !== token || muted || document.hidden) return false;
    try {
      // Only the fixed synthesis engine is fetched. A family's words stay on the device.
      const { renderPersonalPronunciation } = await import('./personal-pronunciation.js');
      if (epoch !== token || muted || document.hidden) return false;
      const bytes = await renderPersonalPronunciation(text);
      if (epoch !== token || muted || document.hidden) return false;
      const buffer = await wordContext.decodeAudioData(bytes);
      return playWordBuffer(buffer, 0, buffer.duration, token, spokenAfter);
    } catch { finish(token); return false; }
  }
  async function speakPersonalWord(text, token, spokenAfter) {
    if (epoch !== token || muted || document.hidden) return false;
    let voice;
    try {
      voice = window.speechSynthesis?.getVoices().find(v => v.localService && /^en(?:-|_|$)/i.test(v.lang));
    } catch {}
    if (voice && window.SpeechSynthesisUtterance) {
      try {
        utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = voice.lang;
        utterance.voice = voice;
        utterance.rate = .85;
        utterance.onend = () => {
          if (token !== epoch) return;
          utterance = null;
          finishWord(token,spokenAfter);
        };
        utterance.onerror = async () => {
          if (epoch !== token) return;
          utterance = null;
          if (!await playLocalEnglish(text, token, spokenAfter))
            finish(token, 'ההקראה לא הצליחה. אפשר לנסות שוב או לפתוח את המילה הכתובה.');
        };
        active = true;
        changed();
        window.speechSynthesis.speak(utterance);
        return true;
      } catch { finish(token); }
    }
    return playLocalEnglish(text, token, spokenAfter);
  }
  async function playExcerpt(src, start, end) {
    if (muted || document.hidden) return;
    stop();
    const token = epoch;
    active = true;
    changed();
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      wordContext ||= new Context();
      await wordContext.resume();
      if (epoch !== token) return;
      const buffer = await getWordBuffer(src);
      if (playWordBuffer(buffer, start, end, token)) return;
    } catch {}
    finish(token, 'המילה לא נטענה. אפשר לנסות שוב או להקשיב למשפט.');
  }
  async function playEnglish(value, spokenAfter, {automatic = false} = {}) {
    if (automatic) {
      if (!follow) return false;
      spokenAfter = undefined;
    }
    const text = String(value || '').trim();
    if (!text || muted || document.hidden) return false;
    stop();
    const token = epoch;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return !automatic && speakPersonalWord(text, token, spokenAfter);
      wordContext ||= new Context();
      // iOS needs the resume call in the tap handler, before fetching the word.
      const [module] = await Promise.all([import('./english-pronunciations.js'), wordContext.resume()]);
      // The sound of a phone can be ready seconds after the tap. A word she has already left is not downloaded.
      if (epoch !== token || muted) return false;
      const clips = await module.loadEnglishPronunciations();
      if (epoch !== token || muted) return false;
      const clip = clips[module.normalizeEnglishWord(text)];
      if (clip) {
        const buffer = await getWordBuffer(clip.src);
        if (playWordBuffer(buffer, clip.start, clip.end, token, spokenAfter)) return true;
      }
    } catch {}
    return !automatic && speakPersonalWord(text, token, spokenAfter);
  }
  function toggle(control) {
    if (active) return stop();
    if (muted) mute(false);
    // On the published site the list of recordings follows the first screen. A press that comes
    // before it waits for the list instead of answering that this screen has no recording.
    const list = !known(current) && !Object.isFrozen(window.AstroVoiceLines) && window.AstroVoiceList;
    if (!list) return play(false, undefined, false, control);
    stop();
    const token = epoch;
    notice = 'ההקלטה נטענת…';
    noticeOwner = control;
    changed();
    list().then(here => {
      if (epoch !== token) return;
      if (here) return play(false, undefined, false, control);
      // Without the list, a screen that brought its own words can still offer the device's voice.
      offerDevice(current.deviceText || current.text, current.id);
      finish(token, deviceOption ? '' : 'ההקלטה לא נטענה. אפשר לנסות שוב.');
    });
  }
  function activate(event) {
    if (!waitingForGesture || !event.isTrusted || !shouldFollow() || event.defaultPrevented) return;
    if (event.type === 'keydown' && (event.repeat || event.isComposing || event.altKey ||
        event.metaKey || event.ctrlKey || ['Escape','Control','Alt','Meta','Shift'].includes(event.key))) return;
    // The audio controls handle their own activation. A navigation/action
    // button may be replacing this screen, so never read its old prompt.
    if (event.target.closest?.('academy-voice,#voice-follow,a,button,[role="button"]')) return;
    play(false, undefined, true);
  }
  window.addEventListener('click', activate);
  window.addEventListener('keydown', activate, true);
  function refresh(allowAutoplay = true) {
    const next = [...layers.values()].at(-1) || page;
    if (['id','text','speaker','guideId','recordingId','silent','auto','exactOnly','afterId','spokenAfter','deviceText','perform'].every(k => next[k] === current[k])) return;
    stop();
    current = next;
    changed();
    if (allowAutoplay) schedule();
  }
  function setNarration(context, owner) {
    const route = globalThis.location?.hash?.split('/')[0];
    if (route !== activity) {
      activity = route;
      heard.clear();
    }
    const next = { ...context, speaker: Object.hasOwn(crew, context.speaker) ? context.speaker : 'kepler' };
    if (owner) {
      // A newly opened sheet becomes the active speaker. Updates behind
      // another open sheet only refresh its stored narration.
      layers.set(owner, next);
    }
    else page = next;
    refresh();
  }
  function clearLayer(owner, {allowAutoplay = false} = {}) {
    layers.delete(owner);
    refresh(allowAutoplay);
  }
  function setFollow(value) {
    follow = Boolean(value);
    store(followKey, follow);
    if (follow) {
      if (muted) mute(false);
      if (shouldFollow()) play(false, undefined, true);
    } else {
      heard.clear();
      stop();
    }
    changed();
  }
  const speakerIcon = '<path d="M3 9h4l5-4v14l-5-4H3z"/>';
  const waves = '<path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>';
  const cross = '<path d="m16 9 5 6m0-6-5 6"/>';
  class VoiceControls extends HTMLElement {
    connectedCallback() {
      if (this.listening) return;
      this.innerHTML = '<button type="button" class="av-play"><img width="32" height="32" alt=""><i aria-hidden="true"></i><span class="av-label" aria-hidden="true">להאזנה</span></button>' +
        '<button type="button" class="av-mute"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"></svg></button>' +
        '<div class="av-notice" popover="manual" hidden><span role="status"></span><button type="button" aria-label="סגירת הודעת ההקראה">סגירה</button></div>';
      this.play = this.querySelector('.av-play');
      if (this.closest('academy-header')) {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'av-follow';
        option.setAttribute('role', 'switch');
        option.setAttribute('aria-label', 'הקראה אוטומטית במעבר בין מסכים');
        option.addEventListener('click', () => setFollow(!follow || muted));
        this.play.after(option);
        this.followButton = option;
      }
      this.sound = this.querySelector('.av-mute');
      this.play.addEventListener('click', () => toggle(this));
      this.sound.addEventListener('click', () => mute(!muted));
      this.device = document.createElement('button');
      this.device.type = 'button';
      this.device.className = 'av-device';
      this.device.textContent = 'הקראה בקול המכשיר';
      this.device.addEventListener('click', () => {
        playDevice();
        this.play.focus({ preventScroll: true });
      });
      this.querySelector('.av-notice button').addEventListener('click', () => {
        deviceOption = undefined;
        if (active) { notice = ''; changed(); } else stop();
        this.play.focus({ preventScroll: true });
      });
      this.listening = () => this.update();
      window.addEventListener('academy-voice-change', this.listening);
      window.addEventListener('resize', this.listening);
      window.visualViewport?.addEventListener('resize', this.listening);
      this.update();
    }
    disconnectedCallback() {
      window.removeEventListener('academy-voice-change', this.listening);
      window.removeEventListener('resize', this.listening);
      window.visualViewport?.removeEventListener('resize', this.listening);
      this.listening = null;
    }
    update() {
      if (this.followButton) {
        const on = follow && !muted;
        this.followButton.setAttribute('aria-checked', String(on));
        this.closest('academy-header')?.querySelector('#voice-follow')?.setAttribute('aria-checked', String(on));
        this.followButton.title = on ? 'להפסיק את ההקראה במעבר בין מסכים' : 'להקריא כל מסך חדש בקול הדמות';
        this.followButton.textContent = 'ליווי קולי';
        this.toggleAttribute('data-following', on);
      }
      const face = this.play.querySelector('img');
      if (face.dataset.speaker !== current.speaker) {
        face.dataset.speaker = current.speaker;
        face.src = './assets/crew-' + current.speaker + '.webp';
      }
      this.play.disabled = !!current.silent;
      // The name starts with the word on the button, so it can be asked for by voice.
      const word = active ? 'לעצירה' : waitingForGesture ? 'להשמעה' : 'להאזנה';
      const playLabel = word + (current.silent ? ' · ' + (current.id === 'arcade-live' ? 'ההקראה מושהית בזמן המשחק' : 'ההקראה מושהית בזמן פענוח האות') :
        active ? ' · עצירת ההקראה' : (muted ? ' · הפעלת הקול' : '') + ' · ' + crew[current.speaker]);
      this.play.querySelector('.av-label').textContent = word;
      this.play.title = playLabel;
      this.play.setAttribute('aria-label', playLabel);
      this.play.setAttribute('aria-pressed', String(active));
      const muteLabel = muted ? 'החזרת כל הצלילים' : 'השתקת כל הצלילים';
      this.sound.title = muteLabel;
      this.sound.setAttribute('aria-label', muteLabel);
      if (this.sound.getAttribute('aria-pressed') !== String(muted)) {
        this.sound.setAttribute('aria-pressed', String(muted));
        this.sound.firstElementChild.innerHTML = speakerIcon + (muted ? cross : waves);
      }
      const message = this.querySelector('.av-notice');
      const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
      const visible = Boolean(notice) && (!noticeOwner || noticeOwner === this) &&
        (dialog ? dialog.contains(this) : !this.closest('dialog'));
      if (!visible) {
        this.device.remove();
        if (message.hidePopover && message.matches(':popover-open')) message.hidePopover();
        message.hidden = true;
        return;
      }
      message.querySelector('span').textContent = notice;
      if (deviceOption && !this.device.isConnected) message.querySelector('span').after(this.device);
      if (!deviceOption) this.device.remove();
      message.hidden = false;
      if (message.showPopover && !message.matches(':popover-open')) message.showPopover();
      const rect = this.getBoundingClientRect();
      const viewport = window.visualViewport;
      const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
      const width = viewport?.width || innerWidth, height = viewport?.height || innerHeight;
      const box = message.getBoundingClientRect();
      message.style.left = Math.max(left + 6, Math.min(rect.right - box.width, left + width - box.width - 6)) + 'px';
      message.style.top = Math.max(top + 6, Math.min(rect.bottom + 4, top + height - box.height - 6)) + 'px';
    }
  }
  customElements.define('academy-voice', VoiceControls);
  window.AstroVoice = Object.freeze({
    setNarration, clearLayer, stop, play, playDevice, tryAside, effect, playEnglish, playExcerpt, enableSound: () => mute(false), setFollow, speakerFor: area => areas[area] || 'kepler',
    get muted() { return muted; }, get follow() { return follow; },
    get active() { return active; }, get notice() { return notice; },
  });
  window.addEventListener('storage', (e) => {
    if (e.key === muteKey || e.key === null) mute(stored(muteKey), false);
    if (e.key === followKey || e.key === null) { follow = stored(followKey); if (!follow) stop(); changed(); }
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) { mute(stored(muteKey), false); follow = stored(followKey); changed(); schedule(); }
  });
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('academy-account-changing', () => { heard.clear(); stop(); });
  deviceVoice();
})();
