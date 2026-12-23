import { assetUrl } from './asset-url.js';

// Safari 15 skips every @container rule and every length in cqw or cqh, and
// the comics and the word atlas are laid out by both. Only such a browser
// loads this file. It reads the same stylesheet as text, measures the boxes
// that the stylesheet names, and switches the same rules by their size.
const across = 'var(--cqw)', down = 'var(--cqh)';
const lengths = {w:across,i:across,h:down,b:down,min:`min(${across},${down})`,max:`max(${across},${down})`};

// The stylesheet in its own order, cut at each @container rule. Every part
// lists the boxes it declares, since a box may exist in one layout only.
export function sizedRules(text) {
  const css = text.replace(/\/\*[^]*?\*\//g,'').replace(/@import[^;]*;/g,'');
  const parts = [];
  function add(body,name = '',when = '') {
    const boxes = [];
    for (const [,selector,rules] of body.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [,label,kind] = rules.match(/container:\s*([\w-]+)\s*\/\s*([\w-]+)/) ||
        rules.match(/container-type:()\s*([\w-]+)/) || [];
      if (kind) boxes.push({selector:selector.trim(),name:label,tall:kind === 'size'});
    }
    parts.push({name,when,boxes,css:body
      .replace(/container(?:-type)?:([^;}]*)/g,(_,kind) => 'contain:'+(/inline/.test(kind) ? 'none' : 'size'))
      .replace(/(-?[\d.]+)cq(min|max|[whib])\b/g,(_,n,unit) => `calc(${lengths[unit]}*${n})`)});
  }
  let from = 0;
  for (const {0:opening,1:name,2:when,index} of css.matchAll(/@container\s+([\w-]+)\s*([^{]+)\{/g)) {
    const start = index+opening.length;
    let end = start;
    for (let depth = 1; depth && end < css.length; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    add(css.slice(from,index));
    add(css.slice(start,end-1),name,when.trim());
    from = end;
  }
  add(css.slice(from));
  return parts;
}

// Each comparison becomes 1 or 0, and then the words between them are read.
export function holds(when,{width,height}) {
  const side = {width,height,'aspect-ratio':width/height};
  let rest = when.replace(/\((min-|max-)?(width|height|aspect-ratio)\s*([:<>])\s*([\d.]+)(?:px)?(?:\s*\/\s*([\d.]+))?\)/g,
    (_,bound,what,sign,n,by = 1) => {
      const now = side[what], limit = n/by;
      return +(bound === 'min-' ? now >= limit : bound === 'max-' ? now <= limit : sign === '<' ? now < limit : now > limit);
    });
  for (let before; before !== rest;) {
    before = rest;
    rest = rest.replace(/\(\s*([01])\s*\)/g,'$1')
      .replace(/([01])\s*and\s*([01])/g,(_,a,b) => a & b)
      .replace(/([01])\s*or\s*([01])/g,(_,a,b) => a | b);
  }
  return rest === '1';
}

async function read(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error('No stylesheet');
  const text = await reply.text();
  const first = [...text.matchAll(/@import\s*(?:url\()?\s*["']([^"']+)/g)].map(([,name]) => read(new URL(name,url)));
  return (await Promise.all(first)).join('')+text;
}

// Stays for the rest of the visit, like the stylesheet it stands in for.
export async function measured(name) {
  const parts = sizedRules(await read(assetUrl(name)));
  const styles = parts.map(({css,when}) => Object.assign(document.createElement('style'),{textContent:css,media:when ? 'not all' : 'all'}));
  const units = document.createElement('style');
  const on = parts.map(({when}) => !when);
  const boxes = new Map();
  let count = 0;
  const sizes = new ResizeObserver(entries => {
    for (const {target,contentRect:{width,height}} of entries) Object.assign(boxes.get(target) ?? {},{width,height});
    fit();
  });
  function look() {
    parts.forEach(({boxes:kinds},part) => {
      if (on[part]) for (const {selector,name,tall} of kinds) for (const box of document.querySelectorAll(selector)) {
        if (boxes.has(box)) continue;
        box.dataset.cq = ++count;
        boxes.set(box,{part,name,tall,id:count,width:0,height:0});
        sizes.observe(box);
      }
    });
  }
  function fit() {
    for (const [box,{part}] of boxes) if (!box.isConnected || !on[part]) {
      sizes.unobserve(box);
      boxes.delete(box);
      delete box.dataset.cq;
    }
    const seen = [...boxes.values()].filter(({width}) => width);
    // A length belongs to what is inside a box, not to the box itself.
    units.textContent = seen.map(({id,tall,width,height}) =>
      `[data-cq="${id}"]>*{--cqw:${width/100}px;${tall ? `--cqh:${height/100}px` : ''}}`).join('');
    let turned = false;
    parts.forEach(({name,when},part) => {
      if (!when) return;
      const now = seen.some(box => box.name === name && holds(when,box));
      if (now === on[part]) return;
      turned = true;
      on[part] = now;
      styles[part].media = now ? 'all' : 'not all';
    });
    if (!turned) return;
    look();
    fit();
    document.dispatchEvent(new Event('academy-layout'));
  }
  document.head.append(units,...styles);
  new MutationObserver(look).observe(document.querySelector('#content') ?? document.body,{childList:true,subtree:true});
  look();
}
