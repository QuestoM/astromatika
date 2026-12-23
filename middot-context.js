// Only explicitly marked pauses are eligible. The tab stores one anonymous
// impression flag; the persistent device setting contains a single on/off bit.
import { assetUrl } from './asset-url.js';
const prefKey = 'astro.middot.invitations.enabled.v1';
const shownKey = 'astro.middot.invitation.shown.v1';
const returnKey = 'astro.middot.invitation.return.v1';
const prefEvent = 'academy-middot-preference';
const speakers = {thinking:'kepler',physics:'nitza',astronomy:'lyra',classroom:'luma',skills:'roni',english:'pip'};
const safeReturn = /^(?:\.\/math\.html|#area\/(?:thinking|skills|english|classroom)|#(?:physics|astronomy)(?:\/notebook)?|#five(?:\/(?:linear|balance|graph|scale|chance|growth))?|#times(?:\/result)?|#(?:english-vocabulary|english-words|english-radio|morse|typing|class-clock|class-measure|knowledge|quant|analogies|context|logic|expedition))$/;
let temporaryPreference, bank, sheet, opened, dismissOpen, visibleSlot, checkSize;
let claimed = false;

export function middotContextPreference() {
  if (temporaryPreference !== undefined) return temporaryPreference;
  try { return localStorage.getItem(prefKey) !== 'off'; } catch { return true; }
}
export function setMiddotContextEnabled(enabled) {
  try {
    localStorage.setItem(prefKey,enabled ? 'on' : 'off');
    temporaryPreference = undefined;
  } catch {
    temporaryPreference = Boolean(enabled);
  }
  window.dispatchEvent(new Event(prefEvent));
}
export function mountMiddotPreference(slot) {
  if (!slot) return;
  style().catch(() => {});
  const label = document.createElement('label');
  label.className = 'mdi-preference';
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.dataset.midPreference = '';
  toggle.checked = middotContextPreference();
  toggle.addEventListener('change',() => setMiddotContextEnabled(toggle.checked));
  label.append(toggle,'הצעות לסיפורים בהפסקות');
  slot.replaceChildren(label);
}
export function consumeMiddotReturn(cardId) {
  try {
    const value = JSON.parse(sessionStorage.getItem(returnKey));
    sessionStorage.removeItem(returnKey);
    return value?.card === cardId && safeReturn.test(value.href) ? value.href : null;
  } catch { return null; }
}
function rememberReturn(card,href) {
  try {
    if (safeReturn.test(href)) sessionStorage.setItem(returnKey,JSON.stringify({card,href}));
  } catch {}
}
function eligible() {
  if (claimed || !middotContextPreference() || !window.AstroAccounts?.readyToPlay()) return false;
  // Without tab storage we cannot enforce the cap across the separate math page.
  try { return !sessionStorage.getItem(shownKey); } catch { return false; }
}
function style() {
  if (sheet) return sheet;
  const css = document.createElement('link');
  sheet = new Promise((resolve,reject) => {
    css.onload=resolve;
    css.onerror=() => { sheet=undefined;css.remove();reject(new Error('Invitation styles did not load')); };
  });
  css.rel='stylesheet';css.href=assetUrl('middot-context.css');css.dataset.mdiStyle='';
  document.head.append(css);
  return sheet;
}
function node(tag, cls, text) {
  const result=document.createElement(tag);
  if (cls) result.className=cls;
  if (text) result.textContent=text;
  return result;
}
function destination(card = '') {
  const index = location.pathname.endsWith('/math.html') ? './index.html' : '';
  return index + '#knowledge/middot' + (card ? '/' + card : '');
}
function openInvitation(slot, invitation, trigger, options) {
  if (opened?.open || !window.AstroAccounts?.readyToPlay()) return;
  // Native Escape restores focus before the browser dispatches "close". A
  // second activation can therefore arrive while the old layer awaits cleanup.
  dismissOpen?.();
  const dialog=node('dialog','mdi-dialog');
  dialog.dataset.midInvitationDialog='';dialog.dir='rtl';dialog.setAttribute('aria-labelledby','mdi-title');
  const head=node('div','mdi-head');
  const type=node('span','mdi-kind','הפסקת סיפור');
  const title=node('h2','',invitation.title);title.id='mdi-title';title.tabIndex=-1;
  const speech=node('academy-voice','mdi-voice');
  const exit=node('button','mdi-close','סגירה');exit.type='button';exit.dataset.midClose='';
  head.append(type,speech,exit);
  let selected=invitation;
  const chooser=node('label','mdi-situation','בחירת סיפור לפי מקום');
  const select=node('select','');
  select.dataset.midSituation='';
  for (const option of options) {
    select.add(new Option(option.setting,option.context,false,option.context===selected.context));
  }
  chooser.append(select);
  const text=node('p','mdi-text',selected.text);
  text.setAttribute('aria-live','polite');
  const actions=node('div','mdi-actions');
  const story=node('a','mdi-story','לבחור מה יקרה');story.href=destination(invitation.card);story.dataset.midStory='';
  const hub=node('a','mdi-hub','לכל הסיפורים');hub.href=destination();hub.dataset.midHub='';
  const quiet=node('button','mdi-quiet','כיבוי הצעות לסיפורים');quiet.type='button';quiet.dataset.midQuiet='';
  actions.append(story,hub);
  const choice=node('p','mdi-choice','נסי שתי דרכים להמשך הסיפור וגלי מה ישתנה בכל אחת.');
  const panel=node('div','mdi-preview');
  panel.append(title,text,choice,actions);
  const other=node('div','mdi-other');
  if (options.length>1) other.append(chooser);
  other.append(quiet);
  dialog.append(head,panel,other);
  function narrate() {
    window.AstroVoice?.setNarration({id:selected.id,speaker:speakers[selected.area],text:selected.text,auto:false},dialog);
  }
  select.onchange=() => {
    selected=options.find(item => item.context===select.value);
    title.textContent=selected.title;
    text.textContent=selected.text;story.href=destination(selected.card);narrate();
  };
  // A classic math result can itself be modal. Keep the invitation in the
  // same top-layer subtree and return focus to the still-live result.
  (trigger.closest('dialog[open]') || document.body).append(dialog);
  const next = [...(slot.parentElement?.querySelectorAll('a,button,select') || [])].find(el => el !== trigger && !el.disabled);
  let navigating=false;
  function cleanup() {
    if (opened !== dialog) return;
    opened=null;
    dismissOpen=undefined;
    window.AstroVoice?.clearLayer(dialog);
    dialog.remove();
    if (!navigating) (trigger.isConnected && !slot.hidden ? trigger : next)?.focus({preventScroll:true});
  }
  exit.onclick=() => dialog.close();
  quiet.onclick=() => { setMiddotContextEnabled(false);dialog.close(); };
  story.onclick=event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    navigating=true;rememberReturn(selected.card,slot.dataset.midReturn);dialog.close();
  };
  hub.onclick=event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {navigating=true;dialog.close();} };
  dialog.addEventListener('close',cleanup,{once:true});
  opened=dialog;
  dismissOpen = () => {
    navigating=true;
    if (dialog.open) dialog.close();
    cleanup();
  };
  dialog.showModal();
  narrate();
  title.focus({preventScroll:true});
}
function fits(el) {
  const r=el.getBoundingClientRect(), v=window.visualViewport;
  const top=v?.offsetTop || 0, left=v?.offsetLeft || 0;
  if (!r.width || !r.height || r.top < top-1 || r.left < left-1 || r.right>left+(v?.width||innerWidth)+1 || r.bottom>top+(v?.height||innerHeight)+1) return false;
  for(let parent=el.parentElement;parent && parent!==document.body;parent=parent.parentElement) {
    const s=getComputedStyle(parent), b=parent.getBoundingClientRect();
    if (['hidden','clip','scroll','auto'].includes(s.overflowY) && (r.top<b.top-2 || r.bottom>b.bottom+2)) return false;
    if (['hidden','clip','scroll','auto'].includes(s.overflowX) && (r.left<b.left-2 || r.right>b.right+2)) return false;
  }
  return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
}
if (typeof customElements !== 'undefined' && !customElements.get('middot-invitation')) {
  class MiddotInvitation extends HTMLElement {
    connectedCallback() {
      this.hidden=true;
      if (!eligible()) return;
      const area=this.dataset.midSlot, context=this.dataset.midContext;
      if (!Object.hasOwn(speakers,area) || !safeReturn.test(this.dataset.midReturn || '')) return;
      bank ||= import('./middot-cards.js');
      Promise.all([bank,style(),document.fonts?.ready]).then(([{middotCards,middotInvitations}]) => {
        if (!this.isConnected || !eligible()) return;
        const options=[];
        for (const item of middotInvitations.filter(entry=>entry.area===area)) {
          const card=middotCards.find(entry=>entry.id===item.card);
          if (card) options.push({...item,title:card.title,setting:card.setting});
        }
        const invitation=options.find(item=>item.context===context);
        if (!invitation) return;
        const trigger=node('button','mdi-trigger',this.dataset.midLabel || 'הפסקת סיפור');
        trigger.type='button';trigger.dataset.midInvite='';trigger.setAttribute('aria-haspopup','dialog');
        trigger.onclick=()=>openInvitation(this,invitation,trigger,options);
        requestAnimationFrame(() => {
          if (!this.isConnected || !eligible() || document.hidden) return;
          const peers=[...(this.parentElement?.querySelectorAll('a,button,select') || [])].filter(fits);
          this.hidden=false;this.replaceChildren(trigger);
          // A crowded action bar keeps its normal controls. Another, roomier
          // eligible pause can still offer the single invitation for this tab.
          if (!fits(trigger) || !peers.every(fits)) trigger.textContent='סיפור קצר';
          if (!fits(trigger) || !peers.every(fits)) { this.replaceChildren();this.hidden=true;return; }
          trigger.setAttribute('aria-label',trigger.textContent+', '+invitation.title);
          try { sessionStorage.setItem(shownKey,'1'); } catch { this.replaceChildren();this.hidden=true;return; }
          claimed=true;
          visibleSlot=this;
          checkSize=() => {
            if (!this.isConnected || !middotContextPreference()) {checkSize=undefined;return;}
            if (opened) return;
            // An orientation change can free room again for this same offer.
            // Never replace an action the learner could otherwise reach.
            this.hidden=false;
            if (!fits(trigger) || !peers.filter(el=>el.isConnected).every(fits)) this.hidden=true;
          };
        });
      }).catch(() => { bank=undefined; });
    }
    disconnectedCallback() {
      if (visibleSlot !== this) return;
      visibleSlot=undefined;
      checkSize=undefined;
      dismissOpen?.();
    }
  }
  customElements.define('middot-invitation',MiddotInvitation);
  function refreshPreference() {
    const enabled=middotContextPreference();
    document.querySelectorAll('input[data-mid-preference]').forEach(el=>{ el.checked=enabled; });
    if (!enabled) document.querySelectorAll('middot-invitation').forEach(el=>{el.hidden=true;});
  }
  window.addEventListener(prefEvent,refreshPreference);
  window.addEventListener('storage',event=>{if(event.key===prefKey) refreshPreference();});
  window.addEventListener('academy-account-changing',()=>dismissOpen?.());
  window.addEventListener('hashchange',()=>dismissOpen?.());
  window.addEventListener('resize',()=>{ if (checkSize) requestAnimationFrame(()=>requestAnimationFrame(()=>checkSize?.())); });
}
