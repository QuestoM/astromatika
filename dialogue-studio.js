import { phraseSlot, tokens, speakerAt } from './dialogue-books.js';
import { icon } from './dialogue-view.js';
import { segment, clip } from './dialogue-player.js';
import { compareVoice } from './dialogue-signal.js';
import { compareWords } from './dialogue-match.js';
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
  unavailable:'זיהוי מילים לא זמין כרגע. עדיין אפשר לשמוע ולהשוות קצב.',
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
export function practice(sheet,{book,lang,id,page},word,quiet,change,selectedSlot,checkWords=false) {
  const scene = book.pages[page-1];
  const slot = selectedSlot ?? phraseSlot(scene);
  const target = word || (book.mixed ? scene.targets[slot][0] : scene.lines[slot][0]);
  const other = 1-slot;
  const next = word ? slot : other;
  const nextLabel = word ? (book.mixed?'לכל הביטוי':'לכל המשפט') : 'לתור של '+book.names[speakerAt(scene,other)];
  const canSwitch = word || !book.mixed || scene.targets[other];
  const recording = word || book.mixed ? segment(lang,target) : [clip(lang,id,page,slot)];
  const voice = window.AstroVoice;
  const ctrl = new AbortController();
  const {signal} = ctrl;
  const body = sheet.querySelector('section');
  const $ = selector => body.querySelector(selector);
  let reference, attempt, recorder, player, worker, timer;
  let checking = false, status, result, acoustic;
  const quote = () => {
    let i = 0;
    return target.replace(tokens,t=>`<span class="${result?.hits[i++]?'dt-heard':''}">${t}</span>`);
  };
  const bars = a => `<span class="dt-bars" aria-hidden="true">${a.map(y=>`<i style="height:${Math.max(6,100*y)}%"></i>`).join('')}</span>`;
  const pace = () => {
    if (acoustic.speed==='faster') return 'סיימת מהר יותר מהדוגמה. נסי לתת לכל צליל רגע.';
    if (acoustic.speed==='slower') return 'לקחת קצת יותר זמן מהדוגמה. אפשר לשמוע אותה לאט.';
    return acoustic.match==='close'?'הקצב והצליל דומים לדוגמה.':'זמן הדיבור שלך דומה לזמן של הדוגמה.';
  };
  function feedback() {
    if (!reference) return 'מכינים את הדוגמה…';
    if (checking) return 'מזהים מילים במכשיר שלך…';
    if (!attempt) return 'שמעי את הדוגמה ונסי לומר אותה בקול שלך.';
    if (acoustic.quality!=='ok') return messages[acoustic.quality];
    if (!result) return pace();
    if (result.status==='all') return 'המכשיר זיהה את כל המילים! '+pace();
    if (result.status==='some') return 'סימנו מה שהמכשיר זיהה. יכול להיות שאמרת עוד מילים והוא פספס אותן.';
    return 'המכשיר לא בטוח מה שמע. הקשיבי לשני הקולות ונסי שוב אם תרצי.';
  }
  function render(text,focus) {
    if (signal.aborted) return;
    const phase = status || 'idle';
    const live = phase==='recording';
    const active = live || phase==='request' || phase==='finishing';
    const disabled = voice.muted || !reference || active;
    body.dataset.phase = phase;
    body.innerHTML = `<div class="dt-studio-line" lang="${lang}" dir="ltr">${quote()}</div>
      <p role="status">${text || feedback()}</p>
      ${active?`<div class="dt-actions"><button data-act="finish" ${live?'':'disabled'}>${icon('stop')} סיום</button>
        <button data-act="cancel">ביטול</button></div>`:`
        <div class="dt-actions">
          <button data-act="model" ${disabled?'disabled':''}>${icon('speaker')} ${book.mixed||word?'דוגמה':book.names[speakerAt(scene,slot)]}${acoustic?bars(acoustic.referenceBars):''}</button>
          <button data-act="slow" ${disabled?'disabled':''}>${icon('play')} לאט</button>
          ${attempt?`<button data-act="take" ${disabled?'disabled':''}>${icon('voice')} אני ${bars(acoustic.attemptBars)}</button>`:''}
        </div>
        <div class="dt-actions"><button data-act="record" ${disabled||checking?'disabled':''}>${icon('mic')} ${attempt?'לנסות שוב':'להתחיל להקליט'}</button>
        <button data-act="guide" aria-label="הסבר קולי מפיפ" ${voice.muted?'disabled':''}>${icon('speaker')} פיפ</button></div>
        ${voice.muted?'<p>כדי לשמוע ולתרגל, הפעילי קול למעלה.</p>':''}
        <button data-act="check" aria-pressed="${useRecognition}" ${checking||!reference?'disabled':''}>
          ${useRecognition?'✓ זיהוי מילים במכשיר':'זיהוי מילים במכשיר · כ־32 מ״ב בהורדה ראשונה'}</button>
        <small>הזיהוי יכול לטעות. ההקלטה נמשכת עד 8 שניות, נשארת במכשיר ונמחקת בסגירה.</small>
        <div class="dt-studio-links">${canSwitch?`<button data-act="switch">${nextLabel}</button>`:''}<button data-act="quiet">בלי דיבור בביקור הזה</button></div>`}`;
    if (focus) $('[data-act="'+focus+'"]')?.focus({preventScroll:true});
  }

  let useRecognition = checkWords;

  function cancelWorker() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
    checking = false;
  }
  function recognize() {
    if (!attempt || acoustic.quality!=='ok' || !useRecognition) return render();
    checking = true;
    render();
    const fail = () => {
      cancelWorker();
      useRecognition = false;
      render(messages.unavailable);
    };
    try {
      worker = new Worker(new URL('./dialogue-local-worker.js',import.meta.url));
      timer = setTimeout(fail,45000);
      worker.onerror = fail;
      worker.onmessage = ({data})=>{
        if (!checking || signal.aborted) return;
        if (data.type==='ready') {
          const copy = attempt.slice();
          worker.postMessage({samples:copy,lang},[copy.buffer]);
        } else if (data.type==='result') {
          result = compareWords(lang,target,data.text);
          cancelWorker();
          render();
        } else fail();
      };
      worker.postMessage({type:'load'});
    } catch { fail(); }
  }

  function clearAttempt() {
    recorder?.cancel();
    recorder = null;
    cancelWorker();
    attempt?.fill(0);
    attempt = result = acoustic = status = null;
  }
  function record() {
    if (voice.muted || !reference || checking || recorder) return;
    clearAttempt();
    voice.stop();
    status = 'request';
    render('מחכים לאישור המיקרופון. התחילי כשהסימן האדום יופיע.','cancel');
    recorder = startCapture({
      onStart() {
        status = 'recording';
        render('מקשיבים לך עכשיו. כשתסיימי, לחצי על סיום.','finish');
      },
      onFinish(samples) {
        if (signal.aborted) return samples.fill(0);
        status = recorder = null;
        attempt = samples;
        acoustic = compareVoice(reference,samples);
        recognize();
      },
      onFailure(reason) {
        status = recorder = null;
        render(messages[reason] || messages.error,'model');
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
    if (action==='switch') return change(next,useRecognition);
    if (action==='guide') voice.play(false,{speaker:'pip',id:attempt?'dialogue-repeat':'dialogue-studio'});
    if (action==='model') hear(reference);
    if (action==='slow') slowExample();
    if (action==='take') hear(attempt);
    if (action==='record') record();
    if (action==='finish' && recorder && status==='recording') {
      status = 'finishing';
      render('משווים את שני הקולות…');
      recorder.finish();
    }
    if (action==='cancel') {clearAttempt(); render(null,'record');}
    if (action==='check') {
      useRecognition = !useRecognition;
      result = null;
      if (attempt) recognize();
      else render(useRecognition?'נזהה את המילים אחרי ההקלטה. ההורדה הראשונה יכולה לקחת רגע.':null,'check');
    }
  },{signal});
  function suspend() {
    clearAttempt();
    voice.stop();
    render('התרגול נעצר. אפשר להתחיל שוב כשתרצי.');
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();},{signal});
  window.addEventListener('pagehide',suspend,{signal});
  window.addEventListener('academy-audio-mute',()=>voice.muted?suspend():render(),{signal});
  render();
  example(recording,signal).then(samples=>{
    if (!signal.aborted) {
      reference = samples;
      render();
    }
  }).catch(()=>render(messages.example));
  return () => {
    ctrl.abort();
    voice.stop();
    clearAttempt();
    player?.close().catch(()=>{});
  };
}
