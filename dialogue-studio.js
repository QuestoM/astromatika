import { phraseSlot, tokens, speakerAt, wordsFor } from './dialogue-stories.js';
import { icon, mixed } from './dialogue-markup.js';
import { segment, clip } from './dialogue-player.js';
import { compareVoice } from './dialogue-signal.js';
import { wordCheck, packSize } from './dialogue-word-check.js';
import { startCapture } from './dialogue-capture.js';

const rate = 16000;
const messages = {
  silence:'כמעט לא שמענו קול. נסי להתקרב למיקרופון.',
  short:'שמענו רק רגע קצר. חכי לסימן ואמרי את כל המילים.',
  noisy:'קשה להפריד בין הדיבור לרעש. אפשר להקשיב ולנסות אחר כך.',
  clipped:'הצליל חזק מאוד. נסי להתרחק מעט מהמיקרופון.',
  permission:'אין גישה למיקרופון. אפשר להמשיך להקשיב או לאפשר גישה בדפדפן.',
  unsupported:'בדפדפן הזה אפשר להקשיב לדוגמה ולתרגל בלי הקלטה.',
  error:'ההקלטה נקטעה. אפשר לנסות שוב או להקשיב לדוגמה.',
  example:'הדוגמה לא נטענה. אפשר לחזור לסיפור ולנסות שוב.',
};

async function example([src,start=0,end],signal) {
  const response = await fetch(src,{signal});
  if (!response.ok) throw Error();
  const Renderer = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const audio = await new Renderer(1,1,rate).decodeAudioData(await response.arrayBuffer());
  const result = audio.getChannelData(0).slice(Math.round(start*rate),end && Math.round(end*rate));
  if (!result.length) throw Error();
  return result;
}

// Never pass a learner's recording or transcript to the page reader, the DOM,
// storage or analytics. The transport only receives play/stop callbacks.
// The caller may hand over a player it opened inside the tap.
export function practice(sheet,{book,lang,id,page},{word,quiet,change,slot:selectedSlot,player}) {
  const scene = book.pages[page-1];
  const slot = selectedSlot ?? phraseSlot(scene);
  const line = book.mixed ? [scene.targets[slot][0],'',scene.targets[slot][2]] : scene.lines[slot];
  const target = word ? word.word : line[0];
  const parts = word ? [word] : wordsFor(line);
  // How to say it, in vowelled Hebrew, and what she is about to say.
  let spoken = 0;
  const sounds = target.replace(tokens,() => parts[spoken++].sound);
  const meaning = parts.length===1 ? parts[0].meaning : line[1];
  const other = 1-slot;
  const next = word ? slot : other;
  const actor = book.names[speakerAt(scene,slot)];
  const nextLabel = word ? (book.mixed?'לכל הביטוי':'לכל המשפט') : 'לתור של '+book.names[speakerAt(scene,other)];
  const canSwitch = word || !book.mixed || scene.targets[other];
  const recording = word || book.mixed ? segment(lang,target) : [clip(lang,id,page,slot)];
  const voice = window.AstroVoice;
  const ctrl = new AbortController();
  const {signal} = ctrl;
  const body = sheet.querySelector('section');
  const $ = selector => body.querySelector(selector);
  let reference, attempt, recorder, status, acoustic, error;
  const checker = wordCheck(lang,target,progress => progress ? updateMeter() : render(),signal);
  const check = checker.state;
  const eligible = () => acoustic?.quality === 'ok' ? attempt : null;
  const busy = () => ['checking','loading'].includes(check.phase);
  const quote = () => {
    let i = 0;
    return target.replace(tokens,t=>`<span class="${check.result?.hits[i++]?'dt-heard':''}">${t}</span>`);
  };
  function feedback() {
    if (error) return messages[error];
    if (!reference) return 'מכינים את הדוגמה…';
    if (status==='request') return 'אשרי גישה למיקרופון וחכי לסימן האדום.';
    if (status==='recording') return 'עכשיו דברי! נעצור לבד כשתסיימי.';
    if (status==='finishing') return 'משווים את הקצב…';
    if (check.phase==='checking') return 'בודקים את המילים במכשיר שלך…';
    if (check.phase==='loading') return check.cached ? 'מכינים את בדיקת המילים…' : 'ההורדה מתבצעת כאן. אין צורך לפתוח קובץ.';
    if (!attempt) return voice.muted ? 'הקול כבוי. אפשר להקליט גם ככה, או להפעיל קול כדי לשמוע דוגמה.' :
      'הקשיבי לדוגמה. לחצי על המיקרופון וחזרי בקול.';
    if (!eligible()) return messages[acoustic.quality];
    const result = check.result;
    if (result?.status==='some') return 'בירוק המילים שהמכשיר זיהה. אולי פספס חלק. נסי שוב אחרי הדוגמה האיטית.';
    if (result?.status==='uncertain') return 'המכשיר לא בטוח מה שמע. אפשר להשוות לדוגמה ולנסות שוב.';
    if (result?.status==='all') return 'כל המילים זוהו! '+ (acoustic.speed==='similar'?'גם הקצב דומה לדוגמה.':'רוצה להקשיב לקצב שלך?');
    if (acoustic.speed==='faster') return 'סיימת מהר יותר מהדוגמה. נסי שוב עם ״לאט״.';
    if (acoustic.speed==='slower') return 'לקחת עוד רגע. הקשיבי לדוגמה לאט ונסי בקצב שלך.';
    return acoustic.match==='close'?'הקצב והצליל דומים לדוגמה!':'משך הדיבור שלך דומה לדוגמה. השווי בין שני הקולות.';
  }
  function updateMeter() {
    const meter = $('progress');
    if (!meter) return;
    meter.max = check.total;
    meter.value = check.loaded;
    $('[data-bytes]').textContent = (check.loaded/1e6).toFixed(1)+' מתוך '+(check.total/1e6).toFixed(1)+' מ״ב';
  }
  function verification() {
    if (busy()) return `<div class="dt-progress">
      ${check.phase==='loading'&&!check.cached?`<progress aria-label="הורדת בדיקת מילים"></progress><small data-bytes></small>`:''}
      <button data-act="check">להמשיך בלי בדיקה</button></div>`;
    const failure = check.phase==='failed';
    const title = failure ? 'לנסות שוב את הבדיקה' : check.enabled ? '✓ בדיקת מילים פעילה' :
      check.cached ? 'להפעיל בדיקת מילים' : 'להוריד בדיקת מילים';
    const hint = failure ? 'אפשר להמשיך גם בלי הבדיקה.' :
      check.enabled ? (check.cached?'':'פעילה עד סגירת החלון.') :
      check.cached ? 'החבילה כבר במכשיר.' : 'לא חובה · כ־'+packSize+' מ״ב<span> לשתי השפות, פעם אחת</span>';
    return `<div class="dt-pack">
      <button data-act="check" data-install="${!check.cached}" aria-pressed="${check.enabled}">${title}</button>
      ${hint?`<small>${hint}</small>`:''}</div>`;
  }
  function render(focus) {
    if (signal.aborted) return;
    const live = status==='recording';
    const silent = voice.muted || !reference;
    const from = document.activeElement?.dataset.act;
    const matched = check.result?.status === 'all';
    const good = matched || (!check.result && !!eligible() && acoustic.speed==='similar');
    body.dataset.phase = status || check.phase;
    body.dataset.result = check.result?.status || '';
    body.dataset.success = String(good);
    body.innerHTML = `<div class="dt-prompt">
      <div class="dt-part"><strong>${word?'מילה אחת':book.mixed?'הביטוי של '+actor:'בתפקיד '+actor}</strong>
        ${canSwitch&&!status&&!busy()?`<button data-act="switch">${nextLabel} ${icon('left')}</button>`:''}</div>
      <div class="dt-studio-line" lang="${lang}" dir="ltr">${quote()}</div>
      <p class="dt-aloud"><b>${sounds}</b>${meaning?`<span>${mixed(lang,meaning)}</span>`:''}</p>
      ${!status?`<div class="dt-replay">
        <button data-act="model" ${silent?'disabled':''}>${icon('speaker')} דוגמה</button>
        <button data-act="slow" ${silent?'disabled':''}>${icon('play')} לאט</button>
        ${attempt?`<button data-act="take" ${silent?'disabled':''}>${icon('voice')} הקול שלי</button>`:''}
      </div>`:''}</div>
      <div class="dt-turn"><p role="status">${feedback()}</p>${status?`
        ${live?'<div class="dt-meter-live" aria-hidden="true">'+Array.from({length:15},()=>'<i></i>').join('')+'</div><button class="dt-action" data-act="finish">'+icon('stop')+' סיום</button>':''}
        <button data-act="cancel">ביטול</button>`:
        `${busy()?'':error==='example'?'<button class="dt-action" data-act="reload">לטעון את הדוגמה שוב</button>':
          `<div class="dt-go"><button data-act="record" class="dt-action${good?' dt-second':''}" ${reference?'':'disabled'}>${icon('mic')} ${attempt?'לנסות שוב':'לחצי ודברי'}</button>
          ${attempt?`<button data-close class="dt-action${good?'':' dt-second'}">לסיפור ${icon('left')}</button>`:''}</div>`}
        ${attempt?'':'<small>ההקלטה נשארת במכשיר ונמחקת בסגירה.</small>'}
        ${verification()}
        ${attempt?'':'<button data-act="quiet">בלי דיבור בביקור הזה</button>'}`}</div>`;
    updateMeter();
    const restore = focus || from;
    if (restore) $('[data-act="'+restore+'"]')?.focus({preventScroll:true});
  }
  function clearAttempt() {
    recorder?.cancel();
    recorder = null;
    attempt?.fill(0);
    attempt = acoustic = status = check.result = null;
    // Without its example the sheet has nothing to offer but loading it again.
    if (error !== 'example') error = null;
  }
  function record() {
    if (!reference || busy() || recorder) return;
    voice.stop();
    clearAttempt();
    status = 'request';
    render('cancel');
    recorder = startCapture({
      onStart() {
        status = 'recording';
        render('finish');
      },
      onLevel(value) {
        const graph = $('.dt-meter-live');
        if (!graph) return;
        const bar = graph.firstElementChild;
        bar.style.height = Math.max(8,100*value)+'%';
        graph.append(bar);
      },
      onFinish(samples) {
        if (signal.aborted) return samples.fill(0);
        status = recorder = null;
        attempt = samples;
        acoustic = compareVoice(reference,samples);
        if (eligible()) {
          attempt = samples.slice(acoustic.from, acoustic.to);
          samples.fill(0);
        }
        checker.check(eligible());
      },
      onFailure(reason) {
        status = recorder = null;
        error = reason;
        render('record');
      },
    });
  }
  // Feed only the published reference to a pitch-preserving media element.
  // Decode the selected excerpt first so slowing down cannot spill into a
  // neighbouring word. The student's attempt stays in memory as PCM.
  function slowExample() {
    const bytes = reference.length * 2;
    const buffer = new DataView(new ArrayBuffer(bytes+44));
    const tag = (at,value) => [...value].forEach((ch,i)=>buffer.setUint8(at+i,ch.charCodeAt()));
    const u16 = (i,x) => buffer.setUint16(i,x,true);
    const u32 = (i,x) => buffer.setUint32(i,x,true);
    tag(0,'RIFF'); u32(4,bytes+36); tag(8,'WAVEfmt '); u32(16,16);
    u16(20,1); u16(22,1); u32(24,rate); u32(28,rate*2); u16(32,2); u16(34,16);
    tag(36,'data'); u32(40,bytes);
    reference.forEach((s,i)=>buffer.setInt16(44+2*i,Math.max(-1,Math.min(1,s))*32767,true));
    voice.play(false,{id:'dialogue-slow',speaker:'pip',perform(audio,done) {
      const url = URL.createObjectURL(new Blob([buffer],{type:'audio/wav'}));
      let cancelled = false;
      const fail = () => {if (!cancelled) done('לא הצלחנו להשמיע את הדוגמה.');};
      audio.src = url;
      audio.playbackRate = .78;
      audio.preservesPitch = true;
      audio.onended = () => done();
      audio.onerror = fail;
      audio.play().catch(fail);
      return () => {
        cancelled = true;
        audio.onended = audio.onerror = null;
        audio.pause();
        audio.playbackRate = 1;
        URL.revokeObjectURL(url);
      };
    }});
  }
  function hear(samples) {
    voice.play(false,{id:'dialogue-example',speaker:'pip',perform(audio,done) {
      let source, buffer, stopped = false;
      const Context = window.AudioContext || window.webkitAudioContext;
      player ||= new Context();
      player.resume().then(()=>{
        if (stopped) return;
        buffer = player.createBuffer(1,samples.length,rate);
        buffer.copyToChannel(samples,0);
        source = player.createBufferSource();
        source.buffer = buffer;
        source.connect(player.destination);
        source.onended = ()=>done();
        source.start();
      }).catch(()=>{ if (!stopped) done('לא הצלחנו להשמיע את הצליל.'); });
      return ()=>{
        stopped = true;
        if (source) {
          source.onended = null;
          source.stop();
          source.disconnect();
          buffer.getChannelData(0).fill(0);
        }
      };
    }});
  }

  body.addEventListener('click',e=>{
    const action = e.target.closest('button')?.dataset.act;
    if (action==='quiet') return quiet();
    if (action==='switch') return change(next);
    if (action==='model') hear(reference);
    if (action==='slow') slowExample();
    if (action==='take') hear(attempt);
    if (action==='record') record();
    if (action==='reload') load();
    if (action==='finish' && recorder && status==='recording') {
      status = 'finishing';
      render();
      recorder.finish();
    }
    if (action==='cancel') {clearAttempt(); render('record');}
    if (action==='check') checker.toggle(eligible());
  },{signal});
  function suspend() {
    checker.stop();
    voice.stop();
    clearAttempt();
    render();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();},{signal});
  window.addEventListener('pagehide',suspend,{signal});
  // Muting silences the examples. Her own take needs no sound and stays.
  window.addEventListener('academy-audio-mute',()=>{ if (!status) render(); },{signal});
  function load() {
    error = null;
    render();
    // Unlock playback during the tap that opened the sheet. There is no
    // capture here. Permission is requested only by the microphone button.
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio && !voice.muted) {
      try {
        player ||= new Audio();
        player.resume().catch(()=>{});
      } catch {}
    }
    const allowPlayback = !voice.muted;
    example(recording,signal).then(samples=>{
      if (signal.aborted) return;
      reference = samples;
      render();
      if (allowPlayback && !document.hidden && !voice.muted) hear(reference);
    }).catch(()=>{ error = 'example'; render(); });
  }
  load();
  return () => {
    ctrl.abort();
    voice.stop();
    clearAttempt();
    player?.close().catch(()=>{});
  };
}
