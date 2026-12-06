import { scienceUnits } from './science-units.js';
import { scienceQuantity } from './science-tip-previews.js';

export const diagramReadingsVoice = {
  id: 'diagram-readings',
  speaker: 'nitza',
  text: 'הנה המספרים והסימנים שמופיעים עכשיו באיור. אפשר לבחור יחידת מידה כדי לשמוע איך קוראים אותה.',
};
const aliases = new Map();
for (const [id, unit] of Object.entries(scienceUnits)) {
  for (const alias of unit.aliases) aliases.set(alias, id);
}
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = new RegExp([...aliases.keys()].sort((a,b) => b.length - a.length).map(escapePattern).join('|'), 'gu');
const stripIsolates = value => String(value).replace(/[\u2066-\u2069]/gu, '');

// Only quantities license a unit. A bare C in a group name or a Hebrew
// ordinal such as מדידה ג׳ is not an electrical charge or a mass.
export function unitReadingParts(value, bare = false) {
  const text = stripIsolates(value);
  const parts = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index, stop = start + match[0].length;
    const before = text.slice(0, start), after = text.slice(stop);
    if (!/\p{N}\s*$/u.test(before) && !(bare && !before.trim() && !after.trim())) continue;
    if (/^[\p{L}\p{N}\/²³^]/u.test(after)) continue;
    if (start > end) parts.push({text:text.slice(end, start)});
    parts.push({id:aliases.get(match[0]), text:match[0]});
    end = stop;
  }
  if (end < text.length) parts.push({text:text.slice(end)});
  return parts;
}

const cache = new WeakMap();

function unitButton(id, spelling) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'unit-term';
  button.dataset.concept = 'unit-' + id;
  button.dataset.unit = id;
  button.dir = /\p{Script=Hebrew}/u.test(spelling) ? 'rtl' : 'ltr';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', scienceUnits[id].brief + ' · הסבר על יחידת המידה');
  button.textContent = spelling;
  return button;
}

function isolateNumbers(text) {
  return text.replace(/[-−+]?\d+(?:[.,:/]\d+)*/g, n => '\u2066' + n + '\u2069');
}

function displayParts(value, bare = false) {
  const parts = unitReadingParts(value, bare);
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].id) parts[i].value = adjoiningValue(parts[i - 1].text);
  }
  for (const part of parts) if (!part.id) part.text = isolateNumbers(part.text);
  // Adjacent international symbols belong in the number's LTR run. Closing
  // it before the tappable % or °C would reverse the pair in an RTL sentence.
  for (let i = 1; i < parts.length; i++) {
    const unit = parts[i], previous = parts[i - 1];
    if (!unit.id || /[א-ת]/u.test(unit.text) || !/\u2069\s*$/u.test(previous.text)) continue;
    previous.text = previous.text.replace(/\u2069(\s*)$/u, '$1');
    if (parts[i + 1]) parts[i + 1].text = '\u2069' + parts[i + 1].text;
    else parts.push({text:'\u2069'});
  }
  return parts;
}

function adjoiningValue(text) {
  const match = /([+−-]?\s*[\d.,]+)\s*$/u.exec(text);
  if (!match) return null;
  const prefix = text.slice(0, match.index).trimEnd();
  const token = match[1].replace(/\s/gu, '');
  if (/[/:×–—…±]$/u.test(prefix) || /\d\s*(?:[-−eE]|עד)$/u.test(prefix) ||
      (/^[-+−]/u.test(token) && /\d$/u.test(prefix))) return null;
  const quantity = scienceQuantity(token);
  if (quantity === null) return null;
  return /מינוס$/u.test(prefix) ? -Math.abs(quantity) : quantity;
}

function setQuantity(button, value) {
  if (value == null) delete button.dataset.value;
  else if (button.dataset.value !== String(value)) button.dataset.value = value;
  return button;
}

// Preserve the actual button nodes when the digits around them change. A tap,
// keyboard focus, and the card's return target survive incoming animation frames.
export function writeUnitReading(container, value) {
  if (!container || cache.get(container) === value) return;
  cache.set(container, value);
  const keep = new Map();
  for (const node of container.children) {
    if (!node.dataset.unit) continue;
    const key = node.dataset.unit + ':' + node.textContent;
    if (!keep.has(key)) keep.set(key, []);
    keep.get(key).push(node);
  }
  let index = 0;
  for (const part of displayParts(value)) {
    const current = container.childNodes[index];
    let node;
    if (part.id) {
      node = keep.get(part.id + ':' + part.text)?.shift() || unitButton(part.id, part.text);
      setQuantity(node, part.value);
    } else {
      node = current?.nodeType === Node.TEXT_NODE ? current : document.createTextNode('');
      if (node.data !== part.text) node.data = part.text;
    }
    if (node !== current) container.insertBefore(node, current || null);
    index++;
  }
  while (container.childNodes.length > index) container.lastChild.remove();
}

// Static measured prose is decorated once, before the layout engine paginates
// it. Choices, labels and actual controls must keep their ordinary click target.
export function markUnitText(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (!node.parentElement?.closest('button, input, select, label, a, output')) nodes.push(node);
  }
  for (const text of nodes) {
    const parts = displayParts(text.data, !!text.parentElement?.closest('[data-drawing-row]'));
    if (!parts.some(part => part.id)) continue;
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      fragment.append(part.id ? setQuantity(unitButton(part.id, part.text), part.value) : part.text);
    }
    text.replaceWith(fragment);
  }
}
