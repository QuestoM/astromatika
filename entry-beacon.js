// A self-contained receiver for the entrance dialog. Nothing from a round is
// written to the learner profile, browser storage or an account request.
const messages = [
  {words:['כאן','תחנת','הירח'], windows:[[3,4],[6],[2]]},
  {words:['הירח','מחזיר','אור'], windows:[[4,5],[2],[6]], fact:'אור השמש פוגע בקרקע של הירח וחלקו חוזר עד אלינו.'},
  {words:['הכריך','מבקש','נחיתה'], windows:[[5,6],[3],[7]]},
  {words:['שבתאי','מוקף','טבעות'], windows:[[2,3],[6],[4]], fact:'מרחוק הן נראות כמו חישוקים. מקרוב רואים שהן עשויות מהמון חתיכות, בעיקר של קרח.'},
  {words:['למאדים','שני','ירחים'], windows:[[6,7],[4],[2]], fact:'לשני הירחים הקטנים קוראים פובוס ודֵימוֹס.'},
  {words:['השביט','עבר','בשלום'], windows:[[3,4],[2],[5]]},
  {words:['השמש','היא','כוכב'], windows:[[2,3],[5],[7]], fact:'השמש זוהרת באור שהיא מייצרת בעצמה. היא הכוכב הקרוב ביותר לכדור הארץ.'},
  {words:['האנטנה','מצאה','גרב'], windows:[[5,6],[7],[3]]},
  {words:['לנוגה','אין','ירחים'], windows:[[4,5],[3],[6]], fact:'גם לכוכב חמה אין ירח שמקיף אותו.'},
  {words:['כוכב','נולד','בערפילית'], windows:[[6,7],[2],[4]], fact:'באזורים מסוימים בתוך ענן גדול של גז ואבק, חומר נאסף בזכות כוח הכבידה. כך יכול להיווצר כוכב.'},
];
const watching = new URL('./assets/crew-roni.webp', import.meta.url).href;
const waving = new URL('./assets/crew-gestures/roni.webp', import.meta.url).href;
export const entryBeaconGuide = 'כאן רוני מתחנת הקשר! מצאי את חלון הקליטה על הסרגל. כשהסמן נכנס לתוכו, הקישי על רווח או על כפתור השידור. שלושה אותות יגלו מסר מהירח. אפשר גם לבחור במצב צעדים ולהתקדם לחיצה אחת בכל פעם.';

export function openEntryBeacon(dialog, back) {
  const entry = dialog.querySelector('.aa-inner');
  const game = document.createElement('section');
  game.className = 'aa-inner eb-game';
  game.dir = 'rtl';
  game.innerHTML = '<header><h2 id="eb-title">חלון השידור של רוני</h2><academy-voice></academy-voice></header>' +
    '<div class="eb-display"><img class="eb-roni" alt="" src="'+watching+'"><div class="eb-transmission"><span data-eb-round></span>' +
    '<div class="eb-words" aria-label="המסר מהירח"></div></div></div>' +
    '<div class="eb-board"><div class="eb-label"><strong>חלון הקליטה</strong><span data-eb-window></span></div>' +
    '<div class="eb-rail" dir="ltr" aria-hidden="true">' +
    Array.from({length:7},(_,i)=>'<span data-eb-slot="'+(i+1)+'">'+(i+1)+'</span>').join('') +
    '<i class="eb-needle"></i></div></div>' +
    '<p class="eb-note" role="status" aria-live="polite" aria-atomic="true"></p>' +
    '<div class="eb-controls"><button type="button" class="aa-primary" data-eb="pulse"></button>' +
    '<button type="button" data-eb="pause" hidden>השהיה</button></div>' +
    '<div class="eb-footer"><button type="button" data-eb="leave">חזרה לכניסה</button>' +
    '<label><input type="checkbox" data-eb-steps> מצב צעדים · בלי תזמון</label></div>';
  entry.hidden = true;
  entry.inert = true;
  dialog.append(game);
  dialog.setAttribute('aria-labelledby','eb-title');
  dialog.dataset.beacon = 'open';
  const btn = game.querySelector('[data-eb=pulse]'), pause = game.querySelector('[data-eb=pause]');
  const rail = game.querySelector('.eb-rail'), needle = game.querySelector('.eb-needle');
  const note = game.querySelector('.eb-note'), toggle = game.querySelector('[data-eb-steps]');
  const roni = game.querySelector('.eb-roni');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  toggle.checked = reduced.matches;
  let mission = 0, round = 0, phase = 'ready', position = 1, elapsed = 0, previous = null, frame = 0;
  let result = '', inactive = false;
  const target = () => messages[mission].windows[round];
  const cell = () => Math.round(position);
  const received = () => target().includes(cell());

  function place() {
    needle.style.left = (100*(position-0.5)/7)+'%';
    rail.dataset.cell = String(cell());
  }
  function stop() {
    cancelAnimationFrame(frame);
    previous = null;
  }
  function tick(at) {
    if (inactive || phase !== 'sweep' || toggle.checked) return;
    if (previous !== null) elapsed += Math.min(100, Math.max(0,at-previous));
    previous = at;
    const travel = elapsed / [3800,3300,3100][round] % 2;
    position = 1 + 6 * (travel <= 1 ? travel : 2-travel);
    place();
    frame = requestAnimationFrame(tick);
  }
  function display() {
    game.dataset.phase = phase;
    game.dataset.paced = String(toggle.checked);
    const pose = phase === 'hit' || phase === 'done' ? waving : watching;
    if (roni.src !== pose) roni.src = pose;
    const message = messages[mission], windowText = target().join(' או ');
    game.querySelector('[data-eb-round]').textContent = phase === 'done' ? 'השידור הושלם' : 'אות '+(round+1)+' מתוך 3';
    game.querySelector('[data-eb-window]').textContent = (target().length>1 ? 'משבצות ' : 'משבצת ')+windowText;
    game.querySelector('.eb-words').replaceChildren(...message.words.map((word,i)=>{
      const chip=document.createElement('span');
      const shown = phase === 'done' || i < round || (i === round && phase === 'hit');
      chip.textContent = shown ? word : '•••';
      chip.setAttribute('aria-label',shown ? word : 'מילה ממתינה');
      chip.classList.toggle('eb-received',shown);
      return chip;
    }));
    for (const slot of rail.querySelectorAll('[data-eb-slot]'))
      slot.classList.toggle('eb-target',target().includes(Number(slot.dataset.ebSlot)));
    const steps=toggle.checked;
    const actions={ready:'התחלת הקליטה',sweep:steps ? 'לקדם משבצת' : 'לשדר עכשיו',paused:'להמשיך',miss:'לנסות שוב',hit:'לאות הבא',done:'לשדר מסר נוסף'};
    btn.textContent=actions[phase];
    pause.hidden=phase!=='sweep' || steps;
    if (phase==='ready') note.textContent=steps ? 'כל לחיצה מקדמת משבצת אחת. בתוך החלון האות ייקלט.' : 'כשהסמן בתוך החלון המואר, לחצי על רווח או על כפתור השידור.';
    else if (phase==='sweep') note.textContent=steps ? 'הסמן במשבצת '+cell()+'. היעד הוא '+windowText+'.' : 'הסמן סורק הלוך ושוב. שדרי בחלון המואר.';
    else if (phase==='paused') note.textContent='הסריקה בהשהיה. אפשר להמשיך מאותה נקודה.';
    else note.textContent=result;
    place();
  }
  function begin() {
    stop();
    elapsed=0;position=1;phase='sweep';
    display();
    if (!toggle.checked) frame=requestAnimationFrame(tick);
  }
  function pulse() {
    if (phase==='done') {mission=(mission+1)%messages.length;round=0;begin();return;}
    if (phase==='hit') {round++;begin();return;}
    if (phase==='ready' || phase==='miss') {begin();return;}
    if (phase==='paused') {
      phase='sweep';display();
      if (!toggle.checked) frame=requestAnimationFrame(tick);
      return;
    }
    if (toggle.checked) {
      position=Math.min(7,cell()+1);
      if (!received()) {display();return;}
    }
    stop();
    if (received()) {
      phase=round===2?'done':'hit';
      result=phase==='done' ? 'המסר נקלט! ״'+messages[mission].words.join(' ')+'״. '+(messages[mission].fact||'') :
        'האות נקלט! המילה שהתגלתה היא ״'+messages[mission].words[round]+'״.';
    } else {
      phase='miss';
      result='שידרת במשבצת '+cell()+'. בניסיון הבא חפשי את '+target().join(' או ')+'.';
    }
    display();
  }
  function hold() {
    if (phase==='sweep' && !toggle.checked) {stop();phase='paused';display();}
  }
  function chooseMode() {
    if (phase==='sweep' || phase==='paused' || phase==='miss') {
      stop();phase='ready';position=1;elapsed=0;
    }
    display();
  }
  function motion(event) {if (event.matches) {toggle.checked=true;chooseMode();}}
  function visibility() {if (document.hidden) hold();}
  function keydown(event) {
    // Only the focused transmit button owns the shortcut. Links, checkboxes,
    // the profile form and the site's global shortcuts retain native behavior.
    if (event.code!=='Space' || event.target!==btn) return;
    event.preventDefault();
    if (!event.repeat) pulse();
  }
  const leave = game.querySelector('[data-eb=leave]');
  btn.addEventListener('click',pulse);
  pause.addEventListener('click',()=>{hold();btn.focus({preventScroll:true});});
  leave.addEventListener('click',back);
  game.addEventListener('keydown',keydown);
  toggle.addEventListener('change',chooseMode);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('blur',hold);
  reduced.addEventListener('change',motion);
  display();
  btn.focus({preventScroll:true});
  window.AstroVoice?.setNarration({id:'entry-beacon',speaker:'roni',text:entryBeaconGuide,auto:false},dialog);
  return () => {
    inactive=true;
    stop();
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('blur',hold);
    reduced.removeEventListener('change',motion);
    game.remove();
    entry.inert=false;entry.hidden=false;
    dialog.removeAttribute('data-beacon');
    dialog.setAttribute('aria-labelledby','aa-title');
  };
}
