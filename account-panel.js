import { assetUrl } from './asset-url.js';
const api = window.AstroAccounts;
const e = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const syncText = {
  guest: '',
  checking: 'בודקת את החשבון…',
  pending: 'השינויים נשמרו במכשיר וממתינים לסנכרון.',
  saving: 'מסנכרנת את ההתקדמות…',
  saved: 'ההתקדמות מסונכרנת לחשבון.',
  partial: 'חלק מהמשחקים עדיין ממתינים לסנכרון. ההתקדמות שמורה במכשיר וננסה לשלוח אותה שוב.',
  offline: 'השינויים נשמרים במכשיר. ננסה שוב כשיהיה חיבור.',
  reauth: 'כדי להמשיך לסנכרן, היכנסי שוב לחשבון.',
};
// Until the account has been read she cannot play, so there are no changes
// of hers to speak of. The line says what the account waits for.
const statusText = (s) =>
  !s.canPlay && s.sync === 'offline' ? 'ההתקדמות מחכה לחיבור. אפשר לנסות לטעון אותה שוב.' : syncText[s.sync];
const messages = {
  invalid_username: 'בחרי כינוי בן 2–24 תווים, ובו לפחות אות אחת בעברית או באנגלית.',
  invalid_password: 'בחרי סיסמה של 6 עד 128 תווים.',
  username_taken: 'הכינוי הזה כבר תפוס. אפשר לבחור כינוי אחר או להיכנס.',
  invalid_credentials: 'הכינוי או הסיסמה שגויים. נסי שוב.',
  rate_limited: 'היו כמה ניסיונות בזמן קצר. נסי שוב בעוד שתי דקות.',
  not_authenticated: 'החיבור לחשבון הסתיים. היכנסי שוב.',
  scope_changed: 'החשבון השתנה בלשונית אחרת. פתחי שוב את החשבון.',
  expired_copy: 'החיבור פג. אפשר להיכנס שוב או לצאת מהמכשיר.',
  pending: 'יש שינויים שעדיין נשמרים. נסי שוב בעוד רגע.',
  busy: 'השירות עסוק לרגע. נסי שוב.',
  import_waiting: 'ההתקדמות המקומית עדיין לא צורפה. היא שמורה במכשיר הזה, ואפשר לנסות שוב.',
};
const button = (key, text, primary = false) =>
  '<button type="button" data-aa="' +
  key +
  '"' +
  (primary ? ' class="aa-primary"' : '') +
  '>' +
  e(text) +
  '</button>';
const forgotten = 'שכחתי שם משתמש או סיסמה';
const entryLinks = () => '<div class="aa-links">' + button('recovery', forgotten) + button('about', 'מה זה משחוק?') + '</div>';
function beaconInvite() {
  return '<button type="button" class="eb-invite" data-aa="beacon"><img alt="" src="'+new URL('./assets/crew-gestures/roni.webp',import.meta.url).href+'">' +
    '<span class="eb-invite-copy"><strong>חלון השידור של רוני</strong><span>מסר מהירח מחכה לפענוח</span></span>' +
    '<span class="eb-launch">▶ למשחק קצר</span></button>';
}

let dialog,
  mode = '',
  busy = false,
  from,
  version = 0,
  discardTarget = null;
let sideView;
function leaveSideView(restore = false) {
  if (!sideView) return;
  const { dispose, opener } = sideView;
  sideView = null;
  dispose();
  if (restore) {
    window.AstroVoice?.setNarration({id:mode === 'gate' ? 'account-gate' : 'account', speaker:'roni', auto:false}, dialog);
    opener.focus({preventScroll:true});
    compact();
  }
}
function openSideView(opener, title, body, narration) {
  const previous = dialog.querySelector('.aa-inner');
  const hadBeacon = dialog.hasAttribute('data-has-beacon');
  const view = document.createElement('section');
  view.className = 'aa-inner';
  view.innerHTML = '<header><h2 id="aa-side-title" tabindex="-1">' + title + '</h2>' + (narration ? '<academy-voice></academy-voice>' : '') + '</header>' +
    body + '<div class="aa-buttons">' + button('side-back', 'בחזרה לכניסה') + '</div>';
  // Keep the original form and its live input values for the return trip.
  previous.replaceWith(view);
  dialog.removeAttribute('data-has-beacon');
  dialog.setAttribute('aria-labelledby', 'aa-side-title');
  sideView = { opener, dispose() {
    view.replaceWith(previous);
    dialog.toggleAttribute('data-has-beacon', hadBeacon);
    dialog.setAttribute('aria-labelledby', 'aa-title');
  }};
  if (narration) window.AstroVoice?.setNarration({id:narration, speaker:'roni'}, dialog);
  else window.AstroVoice?.stop();
  view.querySelector('h2').focus({preventScroll:true});
  compact();
  return view;
}
function openRecoveryContact(opener) {
  const phone = '052-231-3366';
  const tel = '+972' + phone.slice(1).replaceAll('-', '');
  openSideView(opener, 'שחזור חשבון במשחוק',
    '<p>לעזרה בשם המשתמש או בסיסמה, אפשר להתקשר עם הורה לצוות משחוק.</p>' +
    '<a class="aa-phone" href="tel:' + tel + '"><span>חיוג למשחוק</span><bdi dir="ltr">' + phone + '</bdi></a>', 'account-recovery')
    .dataset.aaRecovery = '';
}
// Written for the adult who was asked to approve one more account.
function openAbout(opener) {
  openSideView(opener, 'מה זה משחוק?',
    '<p>אקדמיה של משחקים לבנות: חידות, מתמטיקה, מדעים, שפות, תכנות וסיפורים.</p><dl class="aa-about">' +
    '<dt>איך משחקים?</dt><dd>בכל יום מחכה מסלול קצר של שלוש תחנות. אפשר גם לבחור כל משחק מהמפה, לעצור ולהמשיך אחר כך.</dd>' +
    '<dt>מה צריך כדי להתחיל?</dt><dd>כינוי וסיסמה. לא מבקשים שם מלא, טלפון או דואר אלקטרוני, ואין פרסומות.</dd>' +
    '<dt>ומה עם ההורים?</dt><dd>אחרי הכניסה יש דף להורים. רואים בו מה הבת שלכם כבר עושה לבד ועל מה אפשר לדבר איתה.</dd></dl>')
    .dataset.aaAbout = '';
}
let stylesheet;
function style() {
  if (stylesheet) return stylesheet;
  stylesheet = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = assetUrl('accounts.css');
    link.dataset.accountCss = '';
    link.onload = resolve;
    link.onerror = () => {
      link.remove();
      stylesheet = null;
      reject(Error('stylesheet'));
    };
    document.head.append(link);
  });
  return stylesheet;
}
function signInMode() {
  const s = api.status();
  if (!s.user) return 'login';
  if (s.canPlay) return 'profile';
  // Only an answer of the service says that a session ended. Without a line,
  // or while the account is still being read, the panel waits with her.
  return s.sync === 'reauth' ? 'expired' : 'waiting';
}
// The screen for an account that has just opened behind the entrance.
const openedMode = () => (dialog.hasAttribute('data-entry-required') && api.canPlay() ? 'signed' : signInMode());
// On a tight window Roni's banner makes room while she types. It used to come
// back the moment the field lost focus. That moved the window under her finger,
// and the tap that took the focus away missed its button. The banner now stays
// away until the window is measured and has room again.
let bannerAway = false;
function compact() {
  if (!dialog) return;
  const h = window.visualViewport?.height || innerHeight;
  const field = document.activeElement;
  const typing = !!field?.matches('.aa-dialog input:not([type=checkbox])');
  if (h >= 380) bannerAway = false;
  else if (typing) bannerAway = true;
  const banner = dialog.querySelector('.eb-invite');
  if (banner) banner.style.display = bannerAway ? 'none' : '';
  if (h < 135 && typing) {
    dialog.dataset.entry = field.name;
    const go = dialog.querySelector('[data-aa=key-next]');
    if (go)
      go.textContent =
        field.name === 'username'
          ? 'לסיסמה ←'
          : mode === 'register'
            ? 'יצירת חשבון'
            : mode === 'delete'
              ? 'מחיקה לצמיתות'
              : 'כניסה';
  } else delete dialog.dataset.entry;
  dialog.dataset.tight = String(h < 380);
  dialog.dataset.tiny = String(h < 225);
  dialog.style.setProperty('--aa-vh', h + 'px');
  // The top layer layout viewport is taller than the visual viewport on iOS with an open keyboard.
  dialog.style.setProperty('--aa-top', Math.max(0, window.visualViewport?.offsetTop || 0) + 'px');
}
function entryLocked() {
  return dialog.hasAttribute('data-entry-required') && !api.canPlay();
}
function updateClosePolicy() {
  if (entryLocked()) dialog.setAttribute('closedby', 'none');
  else dialog.removeAttribute('closedby');
}
function close() {
  if (!busy && !entryLocked()) dialog.close();
}
function promptMessage(text) {
  const el = dialog.querySelector('.aa-message');
  if (el) el.textContent = text;
}
function paint(focus = false) {
  if (!dialog) return;
  updateClosePolicy();
  leaveSideView();
  const epoch = ++version,
    s = api.status();
  let title = 'החשבון במשחוק',
    body = '';
  if (mode === 'gate') {
    const hasSave = api.hasGuest();
    title = 'ברוכות הבאות למשחוק';
    body = '<p>נכנסות לחשבון האקדמיה כדי להמשיך למשחק שבחרת ולשמור את ההתקדמות בכל המשחקים.</p>' +
      (hasSave ? '<p>מצאנו משחקים ששמרת בדפדפן הזה. לקחת אותם איתך?</p>' : '') +
      '<div class="aa-buttons">' +
      (hasSave ? button('with-guest', 'המשך עם ההתקדמות', true) : '') +
      button('no-guest', hasSave ? 'המשך בלי להעביר' : 'לכניסה או להרשמה', !hasSave) + '</div>' +
      entryLinks();
  } else if (mode === 'expired') {
    title = 'החיבור לחשבון פג';
    body =
      '<p>ההתקדמות של <b>' +
      e(s.user?.name) +
      '</b> עדיין שמורה במכשיר הזה. כדי לסנכרן אותה צריך להיכנס שוב.</p><div class="aa-message" role="alert"></div>' +
      '<div class="aa-buttons">' +
      button('login', 'כניסה מחדש', true) +
      (s.sync === 'reauth' ? button('forget', 'יציאה מהמכשיר') : '') +
      '</div>';
  } else if (mode === 'waiting') {
    title = s.user?.name ? 'החשבון של ' + s.user.name : title;
    body =
      '<p class="aa-status" role="status">' +
      statusText(s) +
      '</p><div class="aa-message" role="alert"></div><div class="aa-buttons">' +
      button('restore', 'ניסיון נוסף', true) +
      '</div>';
  } else if (mode === 'discard' && discardTarget) {
    title = 'למחוק את העותק המקומי?';
    body =
      '<p>העותק של <b>' +
      e(discardTarget.name) +
      '</b> יימחק מהמכשיר הזה. ' +
      (discardTarget.pending
        ? 'יש שינויים שממתינים לסנכרון. הם יימחקו לצמיתות אם תצאי.'
        : 'שינויים שעדיין לא נשלחו לחשבון יאבדו.') +
      ' ההתקדמות שכבר סונכרנה תישאר בחשבון.</p><div class="aa-message" role="alert"></div><div class="aa-buttons">' +
      button('login', 'כניסה מחדש ושמירה', true) +
      '<button type="button" data-aa="discard" class="aa-danger">מחיקת העותק ויציאה</button></div>';
  } else if (mode === 'login' || mode === 'register') {
    const register = mode === 'register';
    title = register ? 'הרשמה למשחוק' : 'כניסה למשחוק';
    body =
      '<form data-kind="' +
      mode +
      '"><div class="aa-fields"><label>שם משתמש<input name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required maxlength="24" minlength="2" dir="auto" placeholder="הכינוי שלך" ' +
      (!register && s.user ? 'readonly value="' + e(s.user.name) + '"' : '') +
      '></label>' +
      '<label>סיסמה<input type="password" name="password" autocomplete="' +
      (register ? 'new-password' : 'current-password') +
      '" minlength="' +
      (register ? 6 : 1) +
      '" maxlength="128" required placeholder="' +
      (register ? '6 תווים לפחות' : 'הסיסמה שלך') +
      '"></label></div>' +
      (register
        ? '<p class="aa-caption">אפשר לבחור סיסמה שמורכבת רק מספרות. שמרי את הכינוי והסיסמה לכניסה ממכשיר אחר.</p>'
        : '') +
      (api.hasGuest() && !s.user
        ? '<label class="aa-check"><input type="checkbox" name="attach" ' +
          (register || api.requestedGuestTransfer?.() ? 'checked' : '') +
          '> לצרף את ההתקדמות מהמכשיר הזה</label>'
        : '') +
      '<div class="aa-message" role="alert"></div><div class="aa-buttons"><button class="aa-primary" type="submit">' +
      (register ? 'יצירת חשבון' : 'כניסה') +
      '</button>' +
      (s.user
        ? button('expired', 'חזרה')
        : button(register ? 'login' : 'register', register ? 'יש לי חשבון' : 'יצירת חשבון חדש')) +
      '</div>' + (s.user ? button('recovery', forgotten) : register ? '' : entryLinks()) + '</form>';
  } else if (mode === 'delete') {
    title = 'מחיקת החשבון';
    body =
      '<p>החשבון וההישגים ששמורים בו יימחקו. כדי לאשר, הקלידי את הסיסמה של ' +
      e(s.user?.name) +
      '.</p><form data-kind="delete"><label>סיסמה<input type="password" name="password" autocomplete="current-password" required></label><div class="aa-message" role="alert"></div><div class="aa-buttons">' +
      button('profile', 'חזרה') +
      '<button type="submit" class="aa-danger">מחיקה לצמיתות</button></div></form>';
  } else if (mode === 'signed') {
    title = 'החשבון שלך מוכן';
    body =
      '<p>במכשיר אחר נכנסים עם <b>' +
      e(s.user?.name) +
      '</b> ואותה סיסמה.</p><p class="aa-status" role="status">' +
      statusText(s) +
      '</p><div class="aa-buttons">' +
      (s.canPlay ? button('close', 'למשחק', true) : button('restore', 'טעינת ההתקדמות', true)) +
      '</div>';
  } else {
    title = s.user?.name ? 'החשבון של ' + s.user.name : 'החשבון במשחוק';
    body =
      '<p class="aa-status" role="status">' +
      statusText(s) +
      '</p><div class="aa-message" role="alert"></div>' +
      '<div class="aa-buttons">' +
      button('sync', 'סנכרון עכשיו', true) +
      button('logout', 'יציאה מהחשבון') +
      '</div><div class="aa-management">' +
      '<a href="./#parents">דף להורים</a>' +
      button('import', 'צירוף התקדמות מקומית') +
      button('delete', 'מחיקת חשבון') +
      '</div>';
  }
  const hasBeacon = mode==='gate' || (mode==='login' && !s.user);
  dialog.toggleAttribute('data-has-beacon',hasBeacon);
  dialog.innerHTML =
    '<div class="aa-inner"><header><h2 id="aa-title" tabindex="-1">' +
    e(title) +
    '</h2><academy-voice></academy-voice>' +
    (dialog.hasAttribute('data-entry-required') ? '' : button('close', 'סגירה')) +
    '</header>' +
    body + (hasBeacon ? beaconInvite() : '') +
    '<button type="button" data-aa="key-next" class="aa-key-next">הבא ←</button></div>';
  bannerAway = false;
  const narration = mode === 'gate' ? 'account-gate' : mode === 'register' ? 'account-register' : 'account';
  // Speak the public welcome or sign-in instructions once. Profile details,
  // typed fields and account management are never read automatically.
  const welcome = mode === 'gate' || mode === 'register' || (mode === 'login' && dialog.hasAttribute('data-entry-required'));
  window.AstroVoice?.setNarration({ id: narration, speaker: 'roni', auto: welcome }, dialog);
  if (mode === 'profile') {
    const imp = dialog.querySelector('[data-aa=import]');
    imp.hidden = true;
    api
      .canImport()
      .then((ok) => {
        if (epoch === version && dialog?.open) imp.hidden = !ok;
      })
      .catch(() => {});
  }
  compact();
  if (focus) dialog.querySelector('h2').focus({ preventScroll: true });
}
async function action(fn) {
  if (busy) return;
  busy = true;
  const buttons = [...dialog.querySelectorAll('button')];
  buttons.forEach((b) => (b.disabled = true));
  dialog.setAttribute('aria-busy', 'true');
  try {
    await fn();
  } catch (err) {
    if (mode === 'profile' && api.status().sync === 'reauth') {
      mode = 'expired';
      paint(true);
    }
    if (dialog.dataset.entry) document.activeElement?.blur();
    promptMessage(
      messages[err.code || err.message] || 'הפעולה לא הושלמה. בדקי את החיבור ונסי שוב.',
    );
  } finally {
    busy = false;
    dialog?.removeAttribute('aria-busy');
    buttons.forEach((b) => (b.disabled = false));
  }
}
export async function openAccountPanel({ required = false } = {}) {
  await style();
  if (dialog?.open || (required && api.canPlay())) return;
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'aa-dialog';
    dialog.dir = 'rtl';
    dialog.setAttribute('aria-labelledby', 'aa-title');
    document.body.append(dialog);
    // Keep game shortcuts out of the modal, while leaving native dialog,
    // password-manager and text-editing keyboard behavior to the browser.
    for (const type of ['keydown', 'keyup'])
      dialog.addEventListener(type, (ev) => ev.stopPropagation());
    function restoreEntryFocus() {
      if (dialog.open && dialog.hasAttribute('data-entry-required') && !dialog.contains(document.activeElement))
        (dialog.querySelector('[data-eb=pulse]') || dialog.querySelector('h2'))?.focus({ preventScroll: true });
    }
    for (const event of ['load','pageshow','hashchange'])
      window.addEventListener(event, () => requestAnimationFrame(restoreEntryFocus));
    // Some browsers ignore cancel.preventDefault() on repeated close requests
    // without a new user activation. Handle the key before the native watcher,
    // including the brief moment in which a removed game control loses focus.
    function guardEscape(ev) {
      if (ev.key !== 'Escape' || ev.isComposing || !dialog.open || !(sideView || busy || entryLocked())) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.type === 'keydown') {
        if (sideView) leaveSideView(true);
        else restoreEntryFocus();
      }
    }
    window.addEventListener('keydown', guardEscape, true);
    window.addEventListener('keyup', guardEscape, true);
    dialog.addEventListener('cancel', (ev) => {
      if (sideView) {ev.preventDefault();leaveSideView(true);return;}
      if (busy || entryLocked()) {
        ev.preventDefault();
        restoreEntryFocus();
      }
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      if (entryLocked()) {
        dialog.showModal();
        if (sideView) leaveSideView(true);
        restoreEntryFocus();
        return;
      }
      leaveSideView();version++;
      window.AstroVoice?.clearLayer(dialog);
      dialog.removeAttribute('data-entry-required');
      updateClosePolicy();
      window.dispatchEvent(new Event('academy-panel-closed'));
      if (from?.isConnected && from.getClientRects().length) from.focus?.({ preventScroll: true });
    });
    dialog.addEventListener('click', (ev) => {
      if (ev.target.closest('.aa-management a')) close();
      const key = ev.target.closest('[data-aa]')?.dataset.aa;
      if (!key || busy) return;
      if (key === 'recovery') {
        if (!sideView) openRecoveryContact(ev.target.closest('[data-aa=recovery]'));
        return;
      }
      if (key === 'about') {
        if (!sideView) openAbout(ev.target.closest('[data-aa=about]'));
        return;
      }
      if (key === 'side-back') {
        leaveSideView(true);
        return;
      }
      if (key === 'beacon') {
        const opener = ev.target.closest('[data-aa=beacon]');
        const epoch = version;
        opener.disabled = true;
        import('./entry-beacon.js').then(({openEntryBeacon}) => {
          if (version===epoch && dialog.open && !sideView && dialog.hasAttribute('data-has-beacon')) {
            sideView = { opener, dispose:openEntryBeacon(dialog, () => leaveSideView(true)) };
            compact();
          }
        }).catch(() => {
          if (version===epoch) opener.querySelector('.eb-launch').textContent='לנסות לטעון שוב';
        }).finally(() => {opener.disabled=false;});
        return;
      }
      if (key === 'key-next') {
        const form = dialog.querySelector('form');
        if (dialog.dataset.entry === 'username') {
          if (form.username.reportValidity()) {
            dialog.dataset.entry = 'password';
            form.password.focus();
          }
        } else if (form?.reportValidity()) {
          form.requestSubmit();
        }
        return;
      }
      if (key === 'close') {
        close();
        return;
      }
      if (key === 'with-guest' || key === 'no-guest') {
        api.handoff(key === 'with-guest');
        return;
      }
      if (key === 'forget') {
        try {
          discardTarget = api.expiredCopy();
          mode = 'discard';
        } catch {
          mode = signInMode();
        }
        paint(true);
        return;
      }
      if (key === 'discard') {
        action(async () => {
          api.discardExpiredCopy(discardTarget?.id);
          discardTarget = null;
          dialog.toggleAttribute('data-entry-required', document.documentElement.hasAttribute('data-academy-entry'));
          mode = 'login';
          paint(true);
        });
        return;
      }
      if (key === 'restore') {
        action(async () => {
          const signed = mode === 'signed';
          await api.sync();
          mode = signed && api.status().sync !== 'reauth' ? 'signed' : openedMode();
          paint(true);
        });
        return;
      }
      if (key === 'sync') {
        action(async () => {
          await api.sync();
          paint();
        });
        return;
      }
      if (key === 'import') {
        action(async () => {
          // A failed attempt rejects, and its message says that the progress still waits here.
          const attached = await api.attachLocal();
          paint();
          promptMessage(attached === false ? 'לא נמצאה במכשיר הזה התקדמות לצירוף.' : 'ההתקדמות המקומית צורפה.');
        });
        return;
      }
      if (key === 'logout') {
        action(async () => {
          await api.leave();
          dialog.toggleAttribute('data-entry-required', document.documentElement.hasAttribute('data-academy-entry'));
          mode = 'login';
          paint(true);
        });
        return;
      }
      // The way back from the sign-in form leads to what is true by now.
      mode = key === 'expired' ? signInMode() : key;
      paint(true);
    });
    dialog.addEventListener('focusin', compact);
    dialog.addEventListener('focusout', () => requestAnimationFrame(compact));
    dialog.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('[data-aa=key-next]')) ev.preventDefault();
    });
    dialog.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = ev.target;
      if (busy) return;
      if (f.dataset.kind === 'delete') {
        action(async () => {
          await api.leave(f.password.value, true);
          dialog.toggleAttribute('data-entry-required', document.documentElement.hasAttribute('data-academy-entry'));
          mode = 'login';
          paint(true);
          promptMessage('החשבון נמחק.');
        });
        return;
      }
      const name = f.username.value.trim(),
        password = f.password.value;
      if (f.dataset.kind === 'register' && [...password].length < 6) {
        promptMessage(messages.invalid_password);
        return;
      }
      action(async () => {
        await api.authenticate(f.dataset.kind, name, password, !!f.attach?.checked);
        mode = 'signed';
        paint(true);
      });
    });
    window.addEventListener('academy-access-changed', () => {
      if (dialog?.open && !api.canPlay() && document.documentElement.hasAttribute('data-academy-entry')) {
        dialog.setAttribute('data-entry-required', '');
        updateClosePolicy();
        if (!busy && ['profile','signed','delete','waiting'].includes(mode)) { mode = signInMode(); paint(true); }
      }
    });
    window.addEventListener('academy-account-status', () => {
      if (dialog?.open) {
        if (!busy && ['profile','waiting'].includes(mode) && api.status().sync === 'reauth') {
          mode = 'expired';
          paint(true);
          return;
        }
        const v = dialog.querySelector('.aa-status');
        if (v) v.textContent = statusText(api.status());
      }
    });
    window.addEventListener('academy-account-changed', () => {
      if (dialog?.open && !busy) {
        mode = openedMode();
        paint(true);
      }
    });
    window.visualViewport?.addEventListener('resize', compact);
    window.visualViewport?.addEventListener('scroll', compact);
    window.addEventListener('resize', compact);
  }
  from = document.activeElement;
  dialog.toggleAttribute('data-entry-required', document.documentElement.hasAttribute('data-academy-entry') && !api.canPlay());
  mode = api.onCloud ? signInMode() : 'gate';
  paint();
  dialog.showModal();
  compact();
  dialog.querySelector('h2').focus({ preventScroll: true });
}
