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
const messages = {
  invalid_username: 'בחרי כינוי בן 2–24 תווים, ובו לפחות אות אחת בעברית או באנגלית.',
  invalid_password: 'בחרי סיסמה של 6 עד 128 תווים.',
  username_taken: 'הכינוי הזה כבר תפוס. אפשר לבחור כינוי אחר או להיכנס.',
  invalid_credentials: 'הכינוי או הסיסמה שגויים. נסי שוב.',
  rate_limited: 'היו כמה ניסיונות בזמן קצר. נסי שוב בהמשך.',
  not_authenticated: 'החיבור לחשבון הסתיים. היכנסי שוב.',
  scope_changed: 'החשבון השתנה בלשונית אחרת. פתחי שוב את החשבון.',
  expired_copy: 'החיבור פג. אפשר להיכנס שוב או לצאת מהמכשיר.',
  pending: 'יש שינויים שעדיין נשמרים. נסי שוב בעוד רגע.',
  busy: 'השירות עסוק לרגע. נסי שוב.',
};
const button = (key, text, primary = false) =>
  '<button type="button" data-aa="' +
  key +
  '"' +
  (primary ? ' class="aa-primary"' : '') +
  '>' +
  e(text) +
  '</button>';
let dialog,
  mode = '',
  busy = false,
  from,
  version = 0,
  discardTarget = null;
let stylesheet;
function style() {
  if (stylesheet) return stylesheet;
  stylesheet = new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./accounts.css?v=1', import.meta.url);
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
  return s.user ? (s.sync === 'reauth' ? 'expired' : 'profile') : 'login';
}
function compact() {
  if (!dialog) return;
  const h = window.visualViewport?.height || innerHeight;
  const field = document.activeElement;
  if (h < 135 && field?.matches('.aa-dialog input:not([type=checkbox])')) {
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
function close() {
  if (!busy) dialog?.close();
}
function promptMessage(text) {
  const el = dialog.querySelector('.aa-message');
  if (el) el.textContent = text;
}
function paint(focus = false) {
  if (!dialog) return;
  const epoch = ++version,
    s = api.status();
  let title = 'חשבון האקדמיה',
    body = '';
  if (mode === 'gate') {
    title = 'לקחת את ההתקדמות שלך?';
    body =
      '<p>החשבון נפתח בגרסה המסונכרנת של האקדמיה. אפשר לקחת לשם את המשחקים ששמרת כאן.</p><div class="aa-buttons">' +
      button('with-guest', 'המשך עם ההתקדמות', true) +
      button('no-guest', 'המשך בלי להעביר') +
      '</div>';
  } else if (mode === 'expired') {
    title = 'החיבור לחשבון פג';
    body =
      '<p>ההתקדמות של <b>' +
      e(s.user?.name) +
      '</b> עדיין שמורה במכשיר הזה. כדי לסנכרן אותה צריך להיכנס שוב.</p><div class="aa-message" role="alert"></div>' +
      '<div class="aa-buttons">' +
      button('login', 'כניסה מחדש', true) +
      button('forget', 'יציאה מהמכשיר') +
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
    title = register ? 'הרשמה לאקדמיה' : 'כניסה לאקדמיה';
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
      '</div></form>';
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
      syncText[s.sync] +
      '</p><div class="aa-buttons">' +
      button('close', 'למשחק', true) +
      '</div>';
  } else {
    title = s.user?.name ? 'החשבון של ' + s.user.name : 'חשבון האקדמיה';
    body =
      '<p class="aa-status" role="status">' +
      syncText[s.sync] +
      '</p><div class="aa-message" role="alert"></div>' +
      '<div class="aa-buttons">' +
      button('sync', 'סנכרון עכשיו', true) +
      button('logout', 'יציאה מהחשבון') +
      '</div><div class="aa-management">' +
      button('import', 'צירוף התקדמות מקומית') +
      button('delete', 'מחיקת חשבון') +
      '</div>';
  }
  dialog.innerHTML =
    '<div class="aa-inner"><header><h2 id="aa-title" tabindex="-1">' +
    e(title) +
    '</h2><academy-voice></academy-voice>' +
    button('close', 'סגירה') +
    '</header>' +
    body +
    '<button type="button" data-aa="key-next" class="aa-key-next">הבא ←</button></div>';
  window.AstroVoice.setNarration({ id: 'account', speaker: 'roni', auto: false }, dialog);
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
export async function openAccountPanel() {
  await style();
  if (!api.onCloud && (!api.onPages || !api.hasGuest())) {
    api.handoff(false);
    return;
  }
  if (dialog?.open) return;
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
    dialog.addEventListener('cancel', (ev) => {
      if (busy) ev.preventDefault();
    });
    dialog.addEventListener('close', () => {
      version++;
      window.AstroVoice.clearLayer(dialog);
      if (!api.returnToGuest()) from?.focus?.({ preventScroll: true });
    });
    dialog.addEventListener('click', (ev) => {
      const key = ev.target.closest('[data-aa]')?.dataset.aa;
      if (!key || busy) return;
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
          if (!api.returnToGuest()) {
            mode = 'login';
            paint(true);
          }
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
          await api.attachLocal();
          paint();
          promptMessage('ההתקדמות המקומית צורפה.');
        });
        return;
      }
      if (key === 'logout') {
        action(async () => {
          await api.leave();
          if (!api.returnToGuest()) {
            mode = 'login';
            paint(true);
          }
        });
        return;
      }
      mode = key;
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
    window.addEventListener('academy-account-status', () => {
      if (dialog?.open) {
        if (!busy && mode === 'profile' && api.status().sync === 'reauth') {
          mode = 'expired';
          paint(true);
          return;
        }
        const v = dialog.querySelector('.aa-status');
        if (v) v.textContent = syncText[api.status().sync];
      }
    });
    window.addEventListener('academy-account-changed', () => {
      if (dialog?.open && !busy) {
        mode = signInMode();
        paint(true);
      }
    });
    window.visualViewport?.addEventListener('resize', compact);
    window.visualViewport?.addEventListener('scroll', compact);
    window.addEventListener('resize', compact);
  }
  from = document.activeElement;
  mode = api.onCloud ? signInMode() : 'gate';
  paint();
  dialog.showModal();
  compact();
  dialog.querySelector('h2').focus({ preventScroll: true });
}
