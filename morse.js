// The 1937 Hebrew alphabet, in transmission order (first pulse on the left).
// https://www.amutakesher.org.il/_Uploads/dbsAttachedFiles/mors2018.pdf
export const MORSE = Object.freeze({
  א: '.-',
  ב: '-...',
  ג: '--.',
  ד: '-..',
  ה: '---',
  ו: '.',
  ז: '--..',
  ח: '....',
  ט: '..-',
  י: '..',
  כ: '-.-',
  ל: '.-..',
  מ: '--',
  נ: '-.',
  ס: '-.-.',
  ע: '.---',
  פ: '.--.',
  צ: '.--',
  ק: '--.-',
  ר: '.-.',
  ש: '...',
  ת: '-',
});
const finalForms = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
const reverse = Object.fromEntries(Object.entries(MORSE).map(([letter, code]) => [code, letter]));
const courses = [
  { name: 'ניצוץ ראשון', letters: 'ותאנ', words: ['את', 'תו', 'תא', 'אות', 'נתון'] },
  { name: 'הד מן הירח', letters: 'ימשה', words: ['שמש', 'מים', 'יום', 'שנה', 'שמים'] },
  { name: 'חגורת הסלעים', letters: 'רדכג', words: ['כדור', 'גשר', 'דרך', 'אור', 'גינה'] },
  { name: 'טבעת הקרח', letters: 'לבחט', words: ['חלל', 'טל', 'לבנה', 'שביל', 'כוכב'] },
  { name: 'שובל של שביט', letters: 'צעפק', words: ['קצב', 'צפון', 'עין', 'קול', 'מצפן'] },
  { name: 'מעבר לאופק', letters: 'סז', words: ['זמן', 'זוהר', 'מסע', 'בסיס', 'סלע'] },
];
const examRx = [
  'אור קטן',
  'גשם כבד',
  'פתח כחול',
  'ירח מלא',
  'כוכב רחוק',
  'ענן זז',
  'גשר זהב',
  'מסלול פנוי',
  'רוח קלה',
  'אות חלש',
  'שביל עפר',
  'אור זוהר',
];
const examTx = [
  'קול צלול',
  'יש קשר',
  'ענן אפור',
  'אור לבן',
  'כדור קטן',
  'צפון רחוק',
  'שמש חמה',
  'בסיס קרוב',
  'ברק סגול',
  'רקיע בהיר',
  'חלל עמוק',
  'גשם קל',
];
const stories = [
  'הממסר הראשון מתעורר. מעבר לקו מחכה גשושית עם משדר קטן וארבע אותיות בלבד.',
  'תחנת הירח קלטה החזר מן המכתש. הפעם כמה נקודות או קווים רצופים יוצרים אות אחת.',
  'אותם סימנים בסדר אחר מובילים ליעד אחר. תחנת הניווט מחכה למילה המדויקת.',
  'חללית המחקר מסתתרת מאחורי טבעת הקרח. גם רצף של ארבע נקודות יכול לעבור את המרחק.',
  'השביט מתרחק. אוזן חדה תבחין בין פ לק, גם כששתי האותיות מכילות ארבעה סימנים.',
  'הדרך חזרה עוברת דרך הממסר האחרון. עכשיו אפשר לחבר מילים למברק שלם.',
];
const speeds = { 6: 200, 8: 150, 10: 120 };
const channels = { both: 'צליל ואור', audio: 'צליל בלבד', light: 'אור בלבד' };
const normalize = (text) =>
  text
    .trim()
    .replace(/[ךםןףץ]/g, (c) => finalForms[c])
    .replace(/\s+/g, ' ');
const wire = (text) =>
  normalize(text)
    .split(' ')
    .map((word) => [...word].map((l) => MORSE[l]).join(' '))
    .join(' / ');
const glyphs = (text) => text.replace(/\./g, '·').replace(/-/g, '━');
const finalEnding = { כ: 'ך', מ: 'ם', נ: 'ן', פ: 'ף', צ: 'ץ' };
const displayWords = (text) =>
  text
    .split(' ')
    .map((word) =>
      word.length > 1 && finalEnding[word.at(-1)] ? word.slice(0, -1) + finalEnding[word.at(-1)] : word,
    )
    .join(' ');
const decode = (text) =>
  text
    .trim()
    .split(/\s*\/\s*/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => reverse[code] || '□')
        .join(''),
    )
    .join(' ');
const order = (items) => {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};
const task = (kind, target) => ({ kind, target });
const dotLabel = (code) => [...code].map((s) => (s === '.' ? 'נקודה' : 'קו')).join(', ');
const html = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const two = (n) => String(n).padStart(2, '0');

export function mountMorse(root, api) {
  root.classList.add('ms-host');
  const raw = api.load() || {};
  const completed = Array.isArray(raw.completed)
    ? [...new Set(raw.completed.filter((i) => Number.isInteger(i) && courses[i]))]
    : [];
  const state = {
    completed,
    certified: Boolean(raw.certified),
    credential: raw.credential || '',
    speed: speeds[raw.speed] ? raw.speed : 8,
    channel: channels[raw.channel] ? raw.channel : 'both',
    run: raw.run || null,
    practiceKeys: raw.practiceKeys === 'symbols' ? 'symbols' : 'key',
  };
  const isTask = (item) =>
    item &&
    ['rx', 'tx'].includes(item.kind) &&
    typeof item.target === 'string' &&
    /^[א-ת ]{1,30}$/.test(item.target);
  if (
    state.run &&
    (!Number.isInteger(state.run.course) ||
      state.run.course < 0 ||
      state.run.course > 6 ||
      !Array.isArray(state.run.queue) ||
      !state.run.queue.length ||
      !state.run.queue.every(isTask) ||
      !Number.isFinite(state.run.total) ||
      !Number.isFinite(state.run.done))
  )
    state.run = null;
  let page = 'lobby',
    selected = state.run?.course ?? courses.findIndex((_, i) => !state.completed.includes(i));
  if (selected < 0) selected = 6;
  let audio = null,
    voice = null,
    played = false,
    assisted = false,
    feedback = null,
    result = null;
  let timers = [],
    nodes = [],
    entry = '',
    pulses = [],
    downAt = null,
    heldBy = '',
    previousUp = null,
    generation = 0,
    gone = false;
  let playing = false,
    labText = 'שלום ירח',
    labMode = 'receive';
  let tool = '',
    atlasIndex = 0,
    transcriptIndex = 0,
    rxDraft = '',
    labWire = '',
    labRead = '';
  const $ = (selector) => root.querySelector(selector);
  const unit = () => speeds[state.speed];
  const exam = () => state.run?.course === 6;
  const current = () => state.run?.queue?.[0];
  const save = () => {
    state.xp = state.completed.length * 40 + (state.certified ? 100 : 0);
    state.percent = Math.round(((state.completed.length + Number(state.certified)) / 7) * 100);
    api.save(state);
  };
  const button = (action, label, cls = '', extra = '') =>
    '<button type="button" data-m="' +
    action +
    '" class="ms-btn ' +
    cls +
    '" ' +
    extra +
    '>' +
    label +
    '</button>';
  const code = (value) => '<bdi dir="ltr" class="ms-code">' + glyphs(value) + '</bdi>';
  const stationName = (i) => courses[i]?.name || 'מבחן קשר';
  function hardStop() {
    generation++;
    playing = false;
    for (const t of timers) clearTimeout(t);
    timers = [];
    for (const n of nodes) {
      try {
        n.stop();
        n.disconnect();
      } catch {}
    }
    nodes = [];
    root.querySelectorAll('.ms-on').forEach((el) => el.classList.remove('ms-on'));
    root.querySelectorAll('[data-playing]').forEach((el) => el.removeAttribute('data-playing'));
  }
  function audioContext() {
    if (state.channel === 'light') return null;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      audio ||= new Audio();
      if (audio.state !== 'running') audio.resume().catch(() => {});
      return audio;
    } catch {
      return null;
    }
  }
  function tone(ctx, start, duration) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 615;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.005);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    if (duration !== null) {
      gain.gain.setValueAtTime(0.12, start + duration - 0.006);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      osc.stop(start + duration + 0.003);
    }
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    return { osc, gain };
  }
  function lamp(on) {
    if (state.channel !== 'audio')
      root.querySelectorAll('.ms-led').forEach((el) => el.classList.toggle('ms-on', on));
  }
  function releaseTone() {
    if (voice) {
      const { osc, gain } = voice;
      voice = null;
      const t = audio.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0, t, 0.002);
      try {
        osc.stop(t + 0.012);
      } catch {}
    }
    lamp(false);
  }
  function cancelPress() {
    downAt = previousUp = null;
    heldBy = '';
    releaseTone();
    $('.ms-key')?.classList.remove('ms-held');
  }
  function clearDraft() {
    cancelPress();
    entry = '';
    pulses = [];
    played = false;
    assisted = false;
    feedback = null;
  }
  const status = (msg) => {
    const notice = $('.ms-status');
    if (notice) notice.textContent = msg;
  };
  async function play(text, marksQuestion = false) {
    hardStop();
    const token = generation,
      ctx = audioContext();
    if (state.channel !== 'light' && ctx?.state !== 'running') {
      try {
        if (ctx) await ctx.resume();
      } catch {}
      if (gone || token !== generation) return;
      if (!ctx || ctx.state !== 'running') {
        status('אין גישה לשמע. אפשר לאפשר שמע בדפדפן או לבחור בערוץ אור בלבד.');
        return;
      }
    }
    const u = unit(),
      lead = 35,
      origin = ctx?.currentTime || 0;
    let at = 0;
    playing = true;
    if (marksQuestion) played = false;
    root.querySelectorAll('.ms-screen').forEach((el) => el.setAttribute('data-playing', 'true'));
    const words = normalize(text).split(' ');
    const timer = (fn, delay) => timers.push(setTimeout(fn, delay));
    words.forEach((word, w) => {
      [...word].forEach((letter, l) => {
        const symbols = MORSE[letter] || '';
        [...symbols].forEach((symbol, s) => {
          const dur = u * (symbol === '-' ? 3 : 1);
          if (ctx) nodes.push(tone(ctx, origin + (at + lead) / 1000, dur / 1000).osc);
          timer(() => lamp(true), lead + at);
          timer(() => lamp(false), lead + at + dur);
          at += dur + (s + 1 < symbols.length ? u : 0);
        });
        if (l + 1 < word.length) at += u * 3;
      });
      if (w + 1 < words.length) at += u * 7;
    });
    status('השידור החל');
    timer(
      () => {
        playing = false;
        if (marksQuestion) {
          played = true;
          if (document.activeElement?.matches('[data-m="play"], .ms-view-title'))
            $('#ms-answer')?.focus({ preventScroll: true });
        }
        root.querySelectorAll('[data-playing]').forEach((el) => el.removeAttribute('data-playing'));
        status(marksQuestion ? 'סוף שידור. מה התקבל בתחנה?' : 'סוף שידור');
      },
      at + lead + 5,
    );
  }
  function resetView() {
    hardStop();
    clearDraft();
  }
  function goto(next) {
    resetView();
    page = next;
    tool = '';
    rxDraft = '';
    labWire = '';
    labRead = '';
    render();
    const anchor = $('.ms-view-title');
    anchor?.focus({ preventScroll: true });
  }
  function readout(text = 'ממתין לשידור') {
    return (
      '<div class="ms-screen"><div class="ms-screen-top"><span><i class="ms-led" aria-hidden="true"></i> ' +
      text +
      '</span><bdi>615 Hz</bdi></div><div aria-hidden="true" class="ms-wave">' +
      [
        2, 2, 2, 5, 11, 23, 10, 3, 2, 2, 8, 15, 30, 15, 6, 2, 2, 2, 4, 10, 24, 11, 4, 2, 2, 6, 17, 38,
        18, 5, 2, 2, 2, 7, 15, 8, 3, 2, 2, 2,
      ]
        .map((h) => '<i style="--h:' + h + 'px"></i>')
        .join('') +
      '</div><div class="ms-screen-foot"><span>תחנת ממסר</span><bdi>ASTRO / CW</bdi></div></div>'
    );
  }
  function settings() {
    return (
      '<div class="ms-settings"><label>קצב שידור <select data-ms-setting="speed">' +
      Object.keys(speeds)
        .map(
          (s) =>
            '<option value="' +
            s +
            '" ' +
            (Number(s) === Number(state.speed) ? 'selected' : '') +
            '>' +
            s +
            ' מילים בדקה</option>',
        )
        .join('') +
      '</select></label><label>ערוץ קליטה <select data-ms-setting="channel">' +
      Object.entries(channels)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (k === state.channel ? 'selected' : '') +
            '>' +
            v +
            '</option>',
        )
        .join('') +
      '</select></label></div>'
    );
  }
  function dictionary(letters) {
    return (
      '<div class="ms-dict">' +
      [...letters]
        .map((c) =>
          button(
            'hear',
            '<strong>' + c + '</strong>' + code(MORSE[c]) + '<small aria-hidden="true">▷</small>',
            'ms-letter',
            'data-letter="' + c + '" aria-label="השמעת ' + c + ', ' + dotLabel(MORSE[c]) + '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function heading(title, tag = '') {
    return (
      '<header class="ms-heading">' +
      (tag ? '<span class="ms-eyebrow">' + tag + '</span>' : '') +
      '<h1 class="ms-view-title" tabindex="-1">' +
      title +
      '</h1></header>'
    );
  }
  function notice() {
    return '<div class="ms-status" role="status"></div>';
  }
  function artwork(label) {
    return (
      '<div class="ms-art"><div class="ms-orbit" aria-hidden="true"><i></i></div>' +
      '<div class="ms-meter">' +
      readout(label) +
      '</div>' +
      notice() +
      '</div>'
    );
  }
  function stage(title, tag, content, artLabel) {
    return (
      '<div class="ms-stage">' +
      artwork(artLabel) +
      '<section class="ms-sheet">' +
      heading(title, tag) +
      content.replace(notice(), '') +
      '</section></div>'
    );
  }
  function toolbar() {
    const backPage = page === 'intro' ? 'stations' : 'lobby';
    const back = tool
      ? button('close-tool', '→ חזרה', 'ms-mini')
      : page !== 'lobby'
        ? button(backPage, page === 'task' ? '→ שמירה ויציאה' : '→ חזרה', 'ms-mini')
        : '';
    const utility =
      tool || (page === 'task' && (exam() || feedback))
        ? ''
        : button('tool', 'קצב וצליל', 'ms-mini', 'data-tool="settings"') +
          button('tool', 'מדריך', 'ms-mini', 'data-tool="guide"');
    return (
      '<div class="ms-bar">' +
      back +
      '<span class="ms-call"><i class="ms-led"></i> נורת קשר</span><div class="ms-tools">' +
      utility +
      '</div></div>'
    );
  }
  function lobby() {
    const pending = state.run?.course ?? courses.findIndex((_, i) => !state.completed.includes(i));
    const next = pending < 0 ? 6 : pending;
    return (
      '<div class="ms-landing"><section class="ms-hero"><div class="ms-hero-copy">' +
      heading('תחנת הקשר', 'קוד מורס בעברית') +
      '<p>אות חלש מגיע מקצה מערכת השמש. פענחי אותו באוזן ועני בקצות האצבעות.</p>' +
      button(
        'launch-main',
        state.run ? 'המשך המשימה ←' : state.completed.length ? 'למשימה הבאה ←' : 'לשידור הראשון ←',
        'ms-primary',
        'data-course="' + next + '"',
      ) +
      '</div><div class="ms-hero-radio">' +
      readout('מקלט התחנה') +
      button('demo', '▷ שידור לדוגמה · האות א', 'ms-demo') +
      '</div>' +
      notice() +
      '</section>' +
      '<nav aria-label="חדרי תחנת הקשר" class="ms-dock">' +
      dock('stations', 'מסלול האיתות', state.completed.length + ' מתוך 6 תחנות', 'violet') +
      dock('atlas', 'אטלס האותיות', '22 אותיות עם צליל', 'mint') +
      dock('lab', 'קו פתוח', 'מעבדת שידור חופשי', 'amber') +
      '</nav></div>'
    );
  }
  function dock(action, label, caption, world) {
    return button(
      action,
      '<img alt="" src="./assets/world-' +
        world +
        '.webp"><span><strong>' +
        label +
        '</strong><small>' +
        caption +
        '</small></span><i aria-hidden="true">←</i>',
      'ms-dock-item',
    );
  }
  function stations() {
    return (
      '<section class="ms-section ms-map"><div class="ms-title-bar">' +
      heading('מסלול האיתות') +
      '<span class="ms-count">' +
      state.completed.length +
      ' מתוך 6</span></div><div class="ms-stations">' +
      courses
        .map((c, i) =>
          button(
            'choose',
            '<img src="./assets/world-' +
              ['violet', 'mint', 'amber', 'blue', 'amber', 'violet'][i] +
              '.webp" alt=""><span><strong>' +
              c.name +
              '</strong><small>' +
              [...c.letters].join(' · ') +
              '</small></span><b>' +
              (state.completed.includes(i) ? '✓' : two(i + 1)) +
              '</b>',
            'ms-station',
            'data-course="' + i + '"',
          ),
        )
        .join('') +
      '</div><div class="ms-exam-link">' +
      button(
        'choose',
        'מבחן קשר עצמאי ←',
        'ms-primary',
        'data-course="6" ' + (state.completed.length === 6 ? '' : 'disabled'),
      ) +
      '<span>' +
      (state.certified
        ? html(state.credential)
        : state.completed.length === 6
          ? 'ארבעה מברקים עצמאיים'
          : 'נפתח לאחר שש התחנות') +
      '</span></div></section>'
    );
  }
  function pager(index, total, action) {
    const btn = (delta, label) =>
      button(
        action,
        label,
        'ms-mini',
        'data-step="' + delta + '" ' + (index + delta < 0 || index + delta >= total ? 'disabled' : ''),
      );
    return (
      '<div class="ms-pages">' +
      btn(-1, '→ הקודם') +
      '<bdi>' +
      (index + 1) +
      ' / ' +
      total +
      '</bdi>' +
      btn(1, 'הבא ←') +
      '</div>'
    );
  }
  function atlas() {
    const alphabet = Object.keys(MORSE).join(''),
      size = 6;
    const text =
      '<p>לחצי על אות כדי לשמוע את המקצב. הסימן שמשמאל משודר ראשון.</p>' +
      dictionary(alphabet.slice(atlasIndex * size, (atlasIndex + 1) * size)) +
      pager(atlasIndex, Math.ceil(alphabet.length / size), 'atlas-step') +
      notice();
    return stage('אטלס האותיות', '22 אותיות בעברית', text, 'מקלט האטלס');
  }
  function utility() {
    if (tool === 'settings')
      return stage(
        'קצב וצליל',
        'הגדרות התחנה',
        settings() +
          '<p>קצב איטי נותן יותר זמן לזהות כל אות. בערוץ אור בלבד עוקבים אחרי הנורה.</p>' +
          button('close-tool', 'חזרה לפעילות ←', 'ms-primary'),
        'מערכת קשר',
      );
    if (tool === 'guide')
      return stage(
        'איך נשמע הקצב?',
        'מדריך המורס',
        '<div class="ms-rules"><strong>נקודה • פעימה אחת</strong><strong>קו ━ שלוש פעימות</strong></div>' +
          '<p>ההפסקה בין סימנים באותה אות אורכת פעימה, בין אותיות שלוש ובין מילים שבע. ך, ם, ן, ף ו־ץ משודרות כמו אותיות הבסיס.</p>' +
          button('demo', '▷ הדגמת נקודה וקו', 'ms-secondary') +
          '<a class="ms-source" href="https://stwww1.weizmann.ac.il/communication/?p=132" target="_blank" rel="noopener noreferrer">טבלת מכון ויצמן ↗</a>' +
          notice(),
        'דוגמת שידור',
      );
    if (tool === 'hint')
      return stage(
        'רמז למשימה',
        'עזרי התחנה',
        '<p>המסר הוא <strong>' +
          current().target +
          '</strong></p>' +
          code(wire(current().target)) +
          '<p>המשימה תחזור בהמשך לניסיון עצמאי.</p>' +
          button('close-tool', 'חזרה למשימה ←', 'ms-primary'),
        'פענוח',
      );
    const symbols = labWire.split(' '),
      size = 5;
    return stage(
      'פס השידור',
      'קו פתוח',
      code(symbols.slice(transcriptIndex * size, (transcriptIndex + 1) * size).join(' ')) +
        pager(transcriptIndex, Math.ceil(symbols.length / size), 'tape-step'),
      'פס השידור',
    );
  }
  function lessonIntro() {
    const assessment = selected === 6,
      resume = state.run?.course === selected;
    const content =
      '<p>' +
      (assessment
        ? 'פענחי שני מברקים ושדרי שניים במפתח. נדרשים ארבעה מברקים מדויקים, כולל ההפסקות בין מילים.'
        : stories[selected]) +
      '</p>' +
      (assessment
        ? ''
        : '<div class="ms-letter-label">לחצי על אות לשמיעת המקצב</div>' +
          dictionary(courses[selected].letters)) +
      (state.run && !resume
        ? '<small>פתיחת התחנה תחליף את המשימה הפעילה. ההישגים שלך שמורים.</small>'
        : '') +
      button(
        'start',
        resume ? 'להמשך המשימה ←' : assessment ? 'לפתיחת הערוץ ←' : 'לתחילת התרגול ←',
        'ms-primary',
      ) +
      notice();
    return stage(
      stationName(selected),
      assessment ? 'משימת סיום' : 'תחנה ' + two(selected + 1) + ' / 06',
      content,
      'מקלט התחנה',
    );
  }
  function begin() {
    if (state.run?.course !== selected) {
      let queue = [];
      if (selected === 6) {
        const r = order(examRx),
          t = order(examTx);
        queue = [task('rx', r[0]), task('tx', t[0]), task('rx', r[1]), task('tx', t[1])];
      } else {
        const letters = [...courses[selected].letters],
          lettersRx = order(letters),
          lettersTx = order(letters);
        for (let i = 0; i < letters.length; i++)
          queue.push(task('rx', lettersRx[i]), task('tx', lettersTx[i]));
        if (selected > 0) {
          const old = order(
            courses
              .slice(0, selected)
              .map((c) => c.letters)
              .join(''),
          );
          queue.push(task('rx', old[0]), task('tx', old[1]));
        }
        const words = order(courses[selected].words);
        queue.push(task('rx', words[0]), task('tx', words[1]));
        if (selected === 5) {
          queue.push(task('rx', 'יש זמן'), task('tx', 'סלע קטן'));
        }
      }
      state.run = {
        course: selected,
        queue,
        total: queue.length,
        done: 0,
        mistakes: 0,
        rx: 0,
        tx: 0,
        channel: state.channel,
        speed: state.speed,
      };
      save();
    } else if (exam()) {
      state.channel = state.run.channel;
      state.speed = state.run.speed;
    }
    goto('task');
    assisted = Boolean(state.run.assisted);
    const pending = state.run.pending;
    if (pending) showFeedback(pending.correct, pending.explanation, true);
  }
  function keyMethod() {
    return page !== 'lab' && exam() ? 'key' : state.practiceKeys;
  }
  function conductor() {
    return (
      '<div class="ms-method" aria-label="דרך שידור">' +
      ['key', 'symbols']
        .map((m, i) =>
          button(
            'method',
            i ? 'בונה סימנים' : 'מפתח מתוזמן',
            keyMethod() === m ? 'ms-active' : '',
            'data-method="' + m + '" aria-pressed="' + (keyMethod() === m) + '"',
          ),
        )
        .join('') +
      '</div>'
    );
  }
  function composer() {
    const timed = keyMethod() === 'key',
      word = page === 'lab' || current().target.includes(' ');
    const selector = page === 'task' && exam() ? '' : conductor();
    const keys = timed
      ? '<button class="ms-key" data-m="key" type="button"><i></i>מפתח איתות <kbd>רווח</kbd></button>'
      : '<div class="ms-symbols">' +
        button('dot', '· נקודה') +
        button('dash', '━ קו') +
        button('letter-gap', 'סוף אות') +
        (word ? button('word-gap', 'סוף מילה') : '') +
        '</div>';
    return (
      '<div class="ms-composer">' +
      selector +
      '<p class="ms-note">' +
      (timed ? 'לחיצה קצרה לנקודה, ארוכה פי שלושה לקו.' : 'אפשר להקיש גם נקודה, מקף, רווח ולוכסן.') +
      '</p>' +
      '<div class="ms-telegraph">' +
      keys +
      '<div class="ms-tape" dir="ltr" aria-label="האותות ששידרת"><bdi class="ms-draft">···</bdi></div></div>' +
      '<div class="ms-actions">' +
      button('submit', page === 'lab' ? 'פענוח השידור' : 'בדיקת השידור', 'ms-primary') +
      button('erase', 'מחיקה', 'ms-secondary') +
      (page === 'task' && !exam() ? button('tool', 'רמז', 'ms-hint-button', 'data-tool="hint"') : '') +
      '</div></div>'
    );
  }
  function question() {
    if (feedback) return review();
    const q = current(),
      rx = q.kind === 'rx',
      seq = Math.min(state.run.done + 1, state.run.total);
    const prompt = rx ? 'מה שידרה התחנה?' : 'לשדר ' + q.target;
    const title = rx ? 'קליטת שידור' : 'שידור לתחנה';
    const content =
      '<div class="ms-task-caption">' +
      title +
      ' · ' +
      seq +
      ' מתוך ' +
      state.run.total +
      '</div>' +
      (rx
        ? button('play', '▷ הפעלת השידור', 'ms-sound') +
          '<form class="ms-answer-form"><label for="ms-answer">הפענוח שלי בעברית</label><div><input id="ms-answer" lang="he" autocomplete="off" spellcheck="false" maxlength="40" value="' +
          html(rxDraft) +
          '"><button type="submit" class="ms-btn ms-primary">בדיקה</button></div></form>'
        : composer()) +
      (rx && !exam() ? button('tool', 'רמז למשימה', 'ms-hint-button', 'data-tool="hint"') : '') +
      notice();
    return stage(
      prompt,
      exam() ? 'מבחן קשר עצמאי' : stationName(selected),
      content,
      rx ? 'ערוץ קליטה' : 'ערוץ שידור',
    );
  }
  function review() {
    const earned = feedback.correct && !assisted,
      q = current();
    return (
      '<div class="ms-feedback">' +
      stage(
        earned ? 'המסר נקלט!' : feedback.correct ? 'המסר פוענח בעזרת רמז' : 'כדאי לכוון שוב',
        stationName(selected),
        '<p>' +
          html(state.run.pending?.explanation || '') +
          '</p>' +
          (!feedback.correct && !exam() ? '<p>' + q.target + ' ' + code(wire(q.target)) + '</p>' : '') +
          button(
            'next',
            state.run.queue.length === 1 && (earned || exam()) ? 'לתוצאות ←' : 'המשך ←',
            'ms-primary',
          ),
        earned ? 'אישור קליטה' : 'משוב מהתחנה',
      ) +
      '</div>'
    );
  }
  function finished() {
    const words =
      selected === 6
        ? 'פענחת ' +
          result.rx +
          ' מתוך 2 מברקים ושידרת ' +
          result.tx +
          ' מתוך 2. ערוץ הקליטה היה ' +
          channels[result.channel] +
          '.'
        : 'פענחת ושידרת את אותיות התחנה ואת מילות התרגול באופן עצמאי.';
    const next =
      selected < 6
        ? button(
            'next-course',
            selected === 5 ? 'למבחן הקשר ←' : 'לתחנה הבאה ←',
            'ms-primary',
            selected === 5 && state.completed.length < 6 ? 'disabled' : '',
          )
        : !result.pass
          ? button('redo', 'למבחן חדש ←', 'ms-primary')
          : '';
    return stage(
      result.pass ? (selected === 6 ? 'הקשר הושלם!' : 'התחנה קלטה אותך!') : 'הקשר כמעט הושלם',
      stationName(selected),
      '<p>' +
        words +
        '</p><div class="ms-actions">' +
        next +
        button('stations', 'למפת התחנות', 'ms-secondary') +
        '</div>',
      'סיכום קשר',
    );
  }
  function lab() {
    const rx = labMode === 'receive',
      other = rx ? 'send' : 'receive';
    const switcher = button(
      'lab-mode',
      rx ? 'מעבר לשידור במפתח' : 'מעבר להאזנה לטקסט',
      'ms-mini ms-switch',
      'data-mode="' + other + '"',
    );
    const active = rx
      ? '<form class="ms-lab-form ms-answer-form"><label for="ms-lab-text">מברק בעברית · עד 24 תווים</label><div><input id="ms-lab-text" dir="rtl" lang="he" value="' +
        html(labText) +
        '" autocomplete="off" maxlength="24"><button type="submit" class="ms-btn ms-primary">▷ השמעה</button></div></form>'
      : composer();
    return stage(
      rx ? 'איך נשמע המברק שלך?' : 'מה יקרא הממסר?',
      'קו פתוח',
      switcher + active + '<div class="ms-lab-output" aria-live="polite"></div>' + notice(),
      rx ? 'ערוץ קליטה' : 'ערוץ שידור',
    );
  }
  function labPlayback() {
    const input = $('#ms-lab-text');
    labText = input.value;
    const cleaned = labText
      .normalize('NFD')
      .replace(/[\u0591-\u05bd\u05bf-\u05c7]/g, '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!cleaned || !/^[א-ת ]+$/.test(cleaned)) {
      hardStop();
      labWire = '';
      $('.ms-lab-output').textContent = '';
      status('אפשר לשדר כאן אותיות עבריות ורווחים.');
      return;
    }
    labWire = wire(cleaned);
    transcriptIndex = 0;
    $('.ms-lab-output').innerHTML = button('tool', 'פס השידור ←', 'ms-mini', 'data-tool="tape"');
    play(cleaned);
  }
  function labDecode() {
    if (!entry.trim() || downAt !== null) {
      status('לפני הפענוח כדאי לשדר מילה במפתח.');
      return;
    }
    const decoded = displayWords(decode(entry));
    labRead = decoded;
    $('.ms-lab-output').innerHTML =
      '<strong>הממסר קלט</strong><span>' +
      html(decoded) +
      '</span>' +
      (decoded.includes('□') ? '<small>ריבוע מציין רצף שאינו משויך לאות בעברית.</small>' : '');
    status(keyMethod() === 'key' ? rhythmError() : '');
  }
  function render() {
    const views = { lobby, stations, atlas, intro: lessonIntro, task: question, lab, result: finished };
    root.innerHTML =
      '<div class="ms-app" dir="rtl" data-view="' +
      (tool || page) +
      '">' +
      toolbar() +
      '<div class="ms-frame">' +
      (tool ? utility() : views[page]()) +
      '</div></div>';
    if (!tool && page === 'lab' && labMode === 'receive' && labWire)
      $('.ms-lab-output').innerHTML = button('tool', 'פס השידור ←', 'ms-mini', 'data-tool="tape"');
    if (!tool && page === 'lab' && labMode === 'send' && labRead)
      $('.ms-lab-output').textContent = 'הממסר קלט ' + labRead;
    refreshDraft();
  }
  function refreshDraft() {
    const out = $('.ms-draft');
    if (out) {
      out.textContent = entry
        ? glyphs(entry)
            .replace(/ \/ /g, ' / ')
            .replace(/ (?=[·━])/g, '  ')
        : '···';
      out.classList.toggle('ms-empty', !entry);
    }
  }
  function uiKey() {
    return (
      !tool &&
      ((page === 'lab' && labMode === 'send') ||
        (page === 'task' && current()?.kind === 'tx' && !feedback))
    );
  }
  function startPress(source) {
    if (!uiKey() || keyMethod() !== 'key' || downAt !== null) return;
    hardStop();
    if (pulses.length >= 140) {
      status('השידור מלא. אפשר לבדוק או למחוק ולהתחיל מחדש.');
      return;
    }
    const now = performance.now();
    if (previousUp !== null) {
      const gap = (now - previousUp) / unit();
      entry += gap >= 5 ? ' / ' : gap >= 2 ? ' ' : '';
      pulses.push({ gap });
    }
    downAt = now;
    heldBy = source;
    const ctx = audioContext();
    if (ctx) voice = tone(ctx, ctx.currentTime, null);
    lamp(true);
    $('.ms-key')?.classList.add('ms-held');
  }
  function endPress(source) {
    if (downAt === null || heldBy !== source) return;
    const now = performance.now(),
      len = (now - downAt) / unit();
    previousUp = now;
    downAt = null;
    heldBy = '';
    releaseTone();
    $('.ms-key')?.classList.remove('ms-held');
    entry += len < 2 ? '.' : '-';
    pulses.push({ len });
    refreshDraft();
  }
  function symbol(value) {
    if (!uiKey() || keyMethod() !== 'symbols' || entry.length >= 130) return;
    if (value === ' ' || value === ' / ') {
      if (!entry.trim() || entry.trim().endsWith('/')) return;
      entry = entry.trimEnd() + value;
    } else entry += value;
    refreshDraft();
  }
  function rhythmError() {
    for (const p of pulses) {
      if (
        page === 'task' &&
        exam() &&
        p.len != null &&
        (p.len < 0.4 || (p.len > 1.7 && p.len < 2.15) || p.len > 4.5)
      )
        return 'כדאי לכוון את משך הלחיצות לפעימה אחת לנקודה ולשלוש פעימות לקו.';
      if (
        page === 'task' &&
        exam() &&
        p.gap != null &&
        (p.gap < 0.35 || (p.gap > 1.7 && p.gap < 2.2) || (p.gap > 4.5 && p.gap < 5.5))
      )
        return 'כדאי לדייק בהפסקות. פעימה אחת בתוך אות, שלוש בין אותיות ושבע בין מילים.';
      if (p.len != null && (p.len < 0.25 || p.len > 4.8))
        return p.len < 0.25
          ? 'הנקודה קצרה מדי. כדאי לתת לה פעימה אחת שלמה.'
          : 'הקו ארוך מדי. כדאי לשחרר אחרי שלוש פעימות.';
      if (p.gap != null && p.gap < 0.2) return 'כדאי להפריד בין סימנים בהפסקה של פעימה.';
      if (p.gap != null && p.gap > 11) return 'ההפסקה ארוכה מדי. בין מילים נדרשת הפסקה של שבע פעימות.';
    }
    return '';
  }
  function showFeedback(correct, explanation, restoring = false) {
    hardStop();
    cancelPress();
    feedback = { correct, assisted };
    if (!restoring) {
      state.run.pending = { correct, explanation };
      save();
    }
    render();
    $('.ms-feedback [data-m="next"]')?.focus({ preventScroll: true });
    status('');
  }
  function submit() {
    if (page !== 'task' || feedback || downAt !== null) return;
    const q = current(),
      rx = q.kind === 'rx';
    if (rx && !played) {
      status(
        playing ? 'השידור עדיין באוויר. כדאי להקשיב עד הסוף.' : 'הפעילי את השידור והאזיני עד הסוף.',
      );
      return;
    }
    const answer = rx ? normalize($('#ms-answer').value) : entry.trim();
    if (!answer) {
      status(rx ? 'צריך לכתוב את מה שהתקבל.' : 'כדאי לשדר סימן לפני הבדיקה.');
      return;
    }
    const matches = rx ? normalize(q.target) === answer : wire(q.target) === answer;
    const timing = !rx && keyMethod() === 'key' ? rhythmError() : '';
    const ok = matches && !timing;
    showFeedback(
      ok,
      ok
        ? assisted
          ? 'המשימה תחזור בהמשך כדי לנסות שוב מהזיכרון.'
          : rx
            ? 'פענחת את השידור במדויק.'
            : 'התחנה קיבלה את השידור שלך.'
        : timing ||
            (rx
              ? 'התחנה שידרה ' + q.target + '.'
              : 'התחנה פענחה ' +
                (displayWords(decode(answer)) || 'רצף ריק') +
                '. ריבוע מציין רצף שאינו אות עברית.'),
    );
  }
  function next() {
    if (!feedback) return;
    const run = state.run,
      q = run.queue.shift(),
      earned = feedback.correct && !feedback.assisted;
    delete run.pending;
    delete run.assisted;
    if (earned) run[q.kind]++;
    else run.mistakes++;
    if (earned || exam()) run.done++;
    else run.queue.push(q);
    if (!run.queue.length) {
      const pass = run.course !== 6 || (run.rx === 2 && run.tx === 2);
      result = { pass, rx: run.rx, tx: run.tx, channel: run.channel };
      if (pass && run.course === 6) {
        state.certified = true;
        state.credential = channels[run.channel] + ' · ' + run.speed + ' מילים בדקה';
      } else if (pass && !state.completed.includes(run.course)) state.completed.push(run.course);
      state.run = null;
      save();
      goto('result');
    } else {
      save();
      goto('task');
    }
  }
  function route(e) {
    const btn = e.target.closest('[data-m]');
    if (!btn || !root.contains(btn) || btn.disabled) return;
    const a = btn.dataset.m;
    if (a === 'tool') {
      if ($('#ms-answer')) rxDraft = $('#ms-answer').value;
      if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
      hardStop();
      cancelPress();
      tool = btn.dataset.tool;
      if (tool === 'hint') {
        assisted = true;
        state.run.assisted = true;
        save();
      }
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'close-tool') {
      hardStop();
      tool = '';
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'atlas-step' || a === 'tape-step') {
      const delta = Number(btn.dataset.step);
      if (a === 'atlas-step') atlasIndex += delta;
      else transcriptIndex += delta;
      hardStop();
      render();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'stations' || a === 'atlas') goto(a);
    if (a === 'lobby') goto('lobby');
    if (a === 'lab') goto('lab');
    if (a === 'lab-mode') {
      if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
      labMode = btn.dataset.mode;
      goto('lab');
    }
    if (a === 'choose' || a === 'launch-main') {
      selected = Number(btn.dataset.course);
      if (selected === 6 && state.completed.length < 6) return;
      if (a === 'launch-main' && state.run?.course === selected) begin();
      else goto('intro');
    }
    if (a === 'start') begin();
    if (a === 'demo') play('א');
    if (a === 'hear') play(btn.dataset.letter);
    if (a === 'play') play(current().target, true);
    if (a === 'method' && uiKey() && (page === 'lab' || !exam())) {
      state.practiceKeys = btn.dataset.method;
      hardStop();
      cancelPress();
      entry = '';
      pulses = [];
      save();
      render();
      refreshDraft();
      $('.ms-view-title')?.focus({ preventScroll: true });
    }
    if (a === 'dot' || a === 'dash' || a === 'letter-gap' || a === 'word-gap')
      symbol({ dot: '.', dash: '-', 'letter-gap': ' ', 'word-gap': ' / ' }[a]);
    if (a === 'erase' && uiKey()) {
      cancelPress();
      entry = '';
      pulses = [];
      refreshDraft();
      labRead = '';
      if ($('.ms-lab-output')) $('.ms-lab-output').textContent = '';
      ($('.ms-key') || $('.ms-view-title'))?.focus({ preventScroll: true });
      status('השידור נמחק');
    }
    if (a === 'submit') {
      if (page === 'lab') labDecode();
      else submit();
    }
    if (a === 'next') next();
    if (a === 'next-course') {
      selected++;
      goto('intro');
    }
    if (a === 'redo') begin();
  }
  const controller = new AbortController(),
    options = { signal: controller.signal };
  root.addEventListener('click', route, options);
  root.addEventListener(
    'submit',
    (e) => {
      if (e.target.matches('.ms-answer-form')) {
        e.preventDefault();
        if (page === 'lab') labPlayback();
        else submit();
      }
    },
    options,
  );
  root.addEventListener(
    'change',
    (e) => {
      const prop = e.target.dataset.msSetting;
      if (!prop || (page === 'task' && exam())) return;
      hardStop();
      cancelPress();
      if (prop === 'speed') state.speed = Number(e.target.value);
      if (prop === 'channel') state.channel = e.target.value;
      if (page === 'task' || page === 'lab') {
        if ($('#ms-lab-text')) labText = $('#ms-lab-text').value;
        entry = '';
        pulses = [];
        played = false;
        const wasAssisted = assisted;
        render();
        refreshDraft();
        assisted = wasAssisted;
        $('.ms-view-title')?.focus({ preventScroll: true });
      }
      save();
    },
    options,
  );
  root.addEventListener(
    'pointerdown',
    (e) => {
      const key = e.target.closest('.ms-key');
      if (key && e.button === 0 && e.isPrimary) {
        e.preventDefault();
        key.focus({ preventScroll: true });
        key.setPointerCapture(e.pointerId);
        startPress(e.pointerId);
      }
    },
    options,
  );
  root.addEventListener('pointerup', (e) => endPress(e.pointerId), options);
  root.addEventListener(
    'pointercancel',
    (e) => {
      if (heldBy === e.pointerId) {
        cancelPress();
        entry = '';
        pulses = [];
        refreshDraft();
        status('הלחיצה נקטעה. אפשר לשדר מחדש.');
      }
    },
    options,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !uiKey() ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        !root.contains(e.target) ||
        e.target.closest('input,select,textarea,summary,a,[contenteditable="true"]')
      )
        return;
      if (
        e.code === 'Space' &&
        keyMethod() === 'key' &&
        (!e.target.closest('button') || e.target.closest('.ms-key'))
      ) {
        e.preventDefault();
        if (!e.repeat) startPress('space');
      }
      const freely = !e.target.closest('button') || e.target.closest('.ms-symbols,.ms-key');
      if (freely && keyMethod() === 'symbols') {
        const value = { Period: '.', Minus: '-', Slash: ' / ', Space: ' ' }[e.code];
        if (value) {
          e.preventDefault();
          if (!e.repeat) symbol(value);
        }
      }
      if (e.code === 'Enter' && !e.repeat && !e.target.closest('button')) {
        e.preventDefault();
        if (page === 'lab') labDecode();
        else submit();
      }
    },
    options,
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (heldBy === 'space' && e.code === 'Space') {
        e.preventDefault();
        endPress('space');
      }
    },
    options,
  );
  function pause() {
    if (downAt !== null || previousUp !== null) {
      cancelPress();
      entry = '';
      pulses = [];
      refreshDraft();
      status('השידור נקטע. אפשר לשדר אותו מחדש.');
    }
    hardStop();
  }
  window.addEventListener('blur', pause, options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    options,
  );
  render();
  return () => {
    root.classList.remove('ms-host');
    gone = true;
    controller.abort();
    hardStop();
    cancelPress();
    if (audio) audio.close().catch(() => {});
  };
}
