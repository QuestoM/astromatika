import { mountSecretToy } from './secret-instruments.js';

const names = { kepler: 'פרופסור קפלר', roni: 'רוני', nitza: 'ניצה', lyra: 'לירה', luma: 'לומה', pip: 'פיפ' };
const colors = { yellow: 'צהוב', cyan: 'טורקיז', magenta: 'מגנטה', white: 'לבן' };

export function secretInstruction(secret) {
  switch (secret.toy) {
    case 'mirror': return 'השלימי מימין את תמונת הראי של הריבועים שמשמאל לקו.';
    case 'echo': return 'נגני את האיתות. נסי להחזיר את הצלילים לפי הסימנים, מהראשון לאחרון.';
    case 'light': return 'איזה שילוב של פנסי אור יוצר אור ' + colors[secret.target] + '? הדליקי וכבי פנסים כדי לגלות.';
    case 'stars': return 'חברי את הכוכבים לפי המספרים, מכוכב אחד ועד הכוכב האחרון.';
    case 'weigh': return 'מה המסה של החפץ שבכף? הוסיפי משקולות עד ששתי כפות המאזניים יתאזנו.';
    case 'words': return 'אילו שתי מילים באנגלית מתחברות למילה שפירושה ' + secret.hebrew + '? בחרי אותן לפי הסדר.';
  }
}

const sentence = text => /[.!?…]$/.test(text) ? text : text + '.';

export function secretNarration(secret, discovery = false) {
  const id = 'secret-' + secret.id;
  const parts = [secret.title, discovery ? secret.discovery : secret.invitation || secretInstruction(secret)];
  return { id: id + (discovery ? '-discovery' : ''), speaker: secret.character,
    text: parts.filter(Boolean).map(sentence).join(' '), guideId: 'area-' + secret.area, auto: false };
}

function node(tag, cls, text) {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (text !== undefined) item.textContent = text;
  return item;
}

export function createSecretStudio({ catalog, isFound, onFind }) {
  const byId = new Map(catalog.map(secret => [secret.id, secret]));
  let panel = null;
  function markButton(button, secret) {
    const found = Boolean(isFound(secret.id));
    button.dataset.found = String(found);
    const name = found ? secret.title : secret.clueLabel;
    if (button.getAttribute('aria-label') !== name) button.setAttribute('aria-label', name);
    if (button.title !== name) button.title = name;
  }
  function clueButton(id) {
    const secret = byId.get(id);
    if (!secret) return null;
    const button = node('button', 'ss-clue');
    button.type = 'button';
    button.dataset.secretClue = id;
    button.setAttribute('aria-haspopup', 'dialog');
    const mark = node('span', 'ss-mark', secret.mark || '✧');
    mark.setAttribute('aria-hidden', 'true');
    button.append(mark);
    markButton(button, secret);
    return button;
  }
  function addClue(slot, id = slot.dataset.secretSlot) {
    const secret = byId.get(id);
    const existing = slot.querySelector(':scope > button.ss-clue[data-secret-clue]');
    if (!secret) {
      existing?.remove();
      return null;
    }
    if (existing?.dataset.secretClue === id) {
      markButton(existing, secret);
      return existing;
    }
    const fresh = clueButton(id);
    if (existing) existing.replaceWith(fresh);
    else slot.append(fresh);
    return fresh;
  }
  function hydrate(root) {
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.matches?.('[data-secret-slot]')) addClue(root);
    root.querySelectorAll('[data-secret-slot]').forEach(slot => addClue(slot));
  }
  function close() {
    panel?.dialog.close();
  }
  function show(id, trigger = document.activeElement) {
    const secret = byId.get(id);
    if (!secret) return;
    if (panel) {
      if (panel.secret.id === id) return;
      panel.cleanup(false);
    }
    const dialog = node('dialog', 'ss-dialog');
    dialog.dir = 'rtl';
    dialog.dataset.secretId = id;
    dialog.dataset.secretToy = secret.toy;
    dialog.dataset.character = secret.character;
    dialog.dataset.secretStage = 'play';
    dialog.setAttribute('aria-labelledby', 'ss-title');
    dialog.setAttribute('aria-describedby', 'ss-instruction');
    const header = node('header', 'ss-head');
    const host = node('img', 'ss-host');
    host.src = './assets/crew-' + secret.character + '.webp';
    host.alt = '';
    const titles = node('div', 'ss-titles');
    const name = node('span', 'ss-captain', names[secret.character]);
    const title = node('h2', '', secret.title);
    title.id = 'ss-title';
    title.tabIndex = -1;
    titles.append(name, title);
    const speech = node('academy-voice', 'ss-voice');
    const exit = node('button', 'ss-exit', '×');
    exit.type = 'button';
    exit.dataset.ssAction = 'close';
    exit.setAttribute('aria-label', 'סגירת התגלית');
    header.append(host, titles, speech, exit);
    const body = node('div', 'ss-body');
    const directions = node('p', 'ss-instruction');
    directions.id = 'ss-instruction';
    const board = node('div', 'ss-board');
    const feedback = node('p', 'ss-feedback');
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-atomic', 'true');
    const controls = node('div', 'ss-controls');
    const nav = node('footer', 'ss-foot');
    const shelf = node('a', 'ss-shelf', 'למגירת המציאות');
    shelf.dataset.ssAction = 'shelf';
    shelf.href = location.pathname.endsWith('/math.html') ? './index.html#passport/pocket' : '#passport/pocket';
    shelf.hidden = true;
    const again = node('button', 'ss-replay', 'לשחק שוב');
    again.type = 'button';
    again.dataset.ssAction = 'replay';
    again.hidden = true;
    nav.append(again, shelf);
    body.append(directions, board, controls, feedback);
    dialog.append(header, body, nav);
    let toy, cleaned = false;
    function start() {
      toy?.dispose?.();
      board.replaceChildren();
      controls.replaceChildren();
      feedback.textContent = '';
      directions.textContent = secret.invitation || secretInstruction(secret);
      dialog.dataset.secretStage = 'play';
      again.hidden = true;
      window.AstroVoice?.setNarration(secretNarration(secret), dialog);
      toy = mountSecretToy(secret, board, controls, message => { feedback.textContent = message; }, () => {
        dialog.dataset.secretStage = 'discovery';
        controls.hidden = true;
        directions.textContent = secret.discovery;
        feedback.textContent = 'פוענח!';
        again.hidden = false;
        window.AstroVoice?.setNarration(secretNarration(secret, true), dialog);
        again.focus({ preventScroll: true });
      });
      controls.hidden = false;
    }
    function cleanup(restoreFocus) {
      if (cleaned) return;
      cleaned = true;
      panel = null;
      toy?.dispose?.();
      window.AstroVoice?.clearLayer(dialog);
      dialog.remove();
      if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
    }
    panel = { secret, dialog, shelf, cleanup };
    dialog.addEventListener('close', () => cleanup(true), { once: true });
    exit.onclick = close;
    shelf.onclick = event => {
      if (shelf.href === location.href) event.preventDefault();
      close();
    };
    again.onclick = () => { start(); title.focus({ preventScroll: true }); };
    dialog.addEventListener('click', e => {
      if (e.target !== dialog || !e.detail) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
    });
    document.body.append(dialog);
    start();
    dialog.showModal();
    title.focus({ preventScroll: true });
    if (isFound(id)) shelf.hidden = false;
    else {
      async function remember() {
        try { await onFind(id); refresh(); }
        catch { /* A storage failure still allows playing the toy. */ }
      }
      remember();
    }
  }
  function refresh() {
    if (panel) panel.shelf.hidden = !isFound(panel.secret.id);
    document.querySelectorAll('button.ss-clue[data-secret-clue]').forEach(button => {
      const secret = byId.get(button.dataset.secretClue);
      if (secret) markButton(button, secret);
    });
  }
  function handleClue(event) {
    const button = event.target.closest?.('button[data-secret-clue]');
    if (!button || !byId.has(button.dataset.secretClue)) return;
    event.preventDefault();
    event.stopPropagation();
    show(button.dataset.secretClue, button);
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') addClue(record.target);
      else for (const child of record.addedNodes) hydrate(child);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-secret-slot'] });
  hydrate(document);
  document.addEventListener('click', handleClue, true);
  window.addEventListener('hashchange', close);
  function destroy() {
    observer.disconnect();
    document.removeEventListener('click', handleClue, true);
    window.removeEventListener('hashchange', close);
    panel?.cleanup(false);
  }
  function open(id, trigger) {
    if (isFound(id)) show(id, trigger);
  }
  return { addClue, clueButton, open, close, refresh, destroy };
}
