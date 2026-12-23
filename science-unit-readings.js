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

// An amount reads from left to right inside a Hebrew line. Its sign, a range
// (380–780) and an international symbol (0.5 Hz, never Hz 0.5) belong to it.
const digits = '[-−+]?\\d+(?:[.,:/]\\d+)*(?:–\\d+(?:[.,:/]\\d+)*)?';
const amounts = new RegExp(digits + '(?:\\s*(?:°C|[°%Ω]|[A-Za-z]+))?', 'g');
export function isolateAmounts(text) {
  return String(text).replace(amounts, amount => '\u2066' + amount + '\u2069');
}

function displayParts(value, bare = false) {
  const parts = unitReadingParts(value, bare);
  for (let i = 1; i < parts.length; i++) {
    if (parts[i].id) parts[i].value = adjoiningValue(parts[i - 1].text);
  }
  for (const part of parts) if (!part.id) part.text = isolateAmounts(part.text);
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

// Numbers stand out from the words around them. A number that has a unit
// stays on one line with it. A line may also break before and after a button,
// so the amount brings along a joined prefix (ב־30 ס״מ), an open bracket and
// the full stop or the dot behind it.
const numeral = new RegExp('(' + digits + ')');
const closing = /^\u2069*(?: ?·|[.,:;!?)]+)/u;
const prefix = /(?:^|[^א-ת])([א-ת]{1,2}־|\()$/u;
function readingNodes(value, bare = false) {
  const nodes = [];
  for (const part of displayParts(value, bare)) {
    if (!part.id) {
      const amount = nodes[nodes.length - 1];
      const tail = amount?.unit && amount.number && closing.exec(part.text)?.[0] || '';
      if (tail) amount.tail = tail;
      for (const [index, piece] of part.text.slice(tail.length).split(numeral).entries())
        if (piece) nodes.push(index % 2 ? {number:piece} : {text:piece});
      continue;
    }
    const gap = /^[\s\u2069]+$/u.test(nodes[nodes.length - 1]?.text || '') ? nodes.pop().text : '';
    if (nodes[nodes.length - 1]?.number) {
      // The amount takes the mark that opens its number's direction along, so it
      // reads the same when it is laid out as a box of its own.
      const {number} = nodes.pop();
      const before = nodes[nodes.length - 1]?.text ? nodes.pop().text : '';
      const opened = before.endsWith('\u2066') ? '\u2066' : '';
      const words = before.slice(0, before.length - opened.length);
      const lead = prefix.exec(words)?.[1] || '';
      if (words.length > lead.length) nodes.push({text:words.slice(0, words.length - lead.length)});
      nodes.push({lead, number:opened + number, gap, unit:part, tail:''});
    } else {
      if (gap) nodes.push({text:gap});
      nodes.push({unit:part});
    }
  }
  return nodes;
}
const unitKey = unit => unit.id + ':' + unit.text;

function amountNode(unit) {
  const node = document.createElement('span');
  node.className = 'sc-amount';
  node.dataset.amount = unitKey(unit);
  node.append('', document.createElement('b'), '', unitButton(unit.id, unit.text), '');
  return node;
}

// Preserve the actual button nodes when the digits around them change. A tap,
// keyboard focus, and the card's return target survive incoming animation frames.
export function writeUnitReading(container, value) {
  if (!container || cache.get(container) === value) return;
  cache.set(container, value);
  const keep = new Map();
  for (const node of container.children) {
    const key = node.dataset.amount || node.dataset.unit && '/' + unitKey({id:node.dataset.unit, text:node.textContent});
    if (!key) continue;
    if (!keep.has(key)) keep.set(key, []);
    keep.get(key).push(node);
  }
  let index = 0;
  for (const {text, lead, number, gap, unit, tail} of readingNodes(value)) {
    const current = container.childNodes[index];
    let node;
    if (unit && number) {
      node = keep.get(unitKey(unit))?.shift() || amountNode(unit);
      const [before, digits, space, button, after] = node.childNodes;
      for (const [part, words] of [[before, lead], [digits, number], [space, gap], [after, tail]])
        if (part.textContent !== words) part.textContent = words;
      setQuantity(button, unit.value);
    } else if (unit) {
      node = setQuantity(keep.get('/' + unitKey(unit))?.shift() || unitButton(unit.id, unit.text), unit.value);
    } else if (number) {
      node = current?.nodeName === 'B' ? current : document.createElement('b');
      if (node.textContent !== number) node.textContent = number;
    } else {
      node = current?.nodeType === Node.TEXT_NODE ? current : document.createTextNode('');
      if (node.data !== text) node.data = text;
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
    const parts = readingNodes(text.data, !!text.parentElement?.closest('[data-drawing-row]'));
    if (!parts.some(part => part.unit)) continue;
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      const button = part.unit && setQuantity(unitButton(part.unit.id, part.unit.text), part.unit.value);
      if (button && part.number) {
        const amount = document.createElement('span');
        amount.className = 'sc-amount';
        amount.append(part.lead + part.number + part.gap, button, part.tail);
        fragment.append(amount);
      } else fragment.append(button || part.number || part.text);
    }
    text.replaceWith(fragment);
  }
}

// The same for an underlined term and for a unit that has no number.
export function keepPunctuation(container) {
  for (const term of container.querySelectorAll('button.concept-term, :not(.sc-amount) > button.unit-term')) {
    const after = term.nextSibling;
    const marks = after?.nodeType === Node.TEXT_NODE && closing.exec(after.data)?.[0];
    if (!marks) continue;
    const together = document.createElement('span');
    together.className = 'sc-together';
    term.replaceWith(together);
    together.append(term, marks);
    after.data = after.data.slice(marks.length);
  }
}
