import { assetUrl } from './asset-url.js';

// Phones that stopped at iOS 15 skip every @container rule and every length
// in cqw or cqh, and small screens depend on them. For those phones only, the
// stylesheet of the room is read again as text. The rules stay the same. Here
// they are switched by the measured size of the room.
const sides={width:({width})=>width,height:({height})=>height,'aspect-ratio':({width,height})=>width/height};

export function sizedRules(text) {
  const css=text.replace(/\/\*[^]*?\*\//g,'').replace(/@import[^;]*;/g,'')
    .replace(/([\d.]+)cq([wh])\b/g,'calc(var(--cq$2)*$1)');
  const groups=[];
  let from=0;
  for(const {0:opening,1:condition,index} of css.matchAll(/@container \w+ ([^{]+)\{/g)) {
    const start=index+opening.length;
    let end=start;
    for(let depth=1;depth&&end<css.length;end++) depth+=css[end]==='{'?1:css[end]==='}'?-1:0;
    const when=[...condition.matchAll(/\((width|height|aspect-ratio)<([\d.]+)(?:px)?\)/g)].map(([,side,limit])=>[side,Number(limit)]);
    groups.push({css:css.slice(from,index),when:[]},{css:css.slice(start,end-1),when});
    from=end;
  }
  groups.push({css:css.slice(from),when:[]});
  return groups;
}

async function read(url) {
  const reply=await fetch(url);
  if(!reply.ok) throw new Error('No stylesheet');
  const text=await reply.text();
  const parts=[...text.matchAll(/@import\s*"([^"]+)"/g)].map(([,name])=>read(new URL(name,url)));
  return (await Promise.all(parts)).join('')+text;
}

export async function measureRoom(room,signal) {
  const groups=sizedRules(await read(assetUrl('body.css')));
  if(signal.aborted) return;
  const styles=groups.map(({css})=>Object.assign(document.createElement('style'),{textContent:css}));
  const sizes=new ResizeObserver(entries=>{
    for(const {target,contentRect} of entries) {
      target.style.setProperty('--cqw',contentRect.width/100+'px');
      target.style.setProperty('--cqh',contentRect.height/100+'px');
      if(target===room) groups.forEach(({when},i)=>{
        styles[i].media=when.every(([side,limit])=>sides[side](contentRect)<limit)?'all':'not all';
      });
    }
  });
  // The board of the oxygen game is drawn anew for every delivery.
  const seen=new WeakSet();
  const look=()=>[room,...room.querySelectorAll('.ba-space,.bo-stage')].forEach(box=>{
    if(seen.has(box)) return;
    seen.add(box);
    sizes.observe(box);
  });
  const watcher=new MutationObserver(look);
  watcher.observe(room,{childList:true,subtree:true});
  document.head.append(...styles);
  room.dataset.measured='';
  look();
  signal.addEventListener('abort',()=>{
    watcher.disconnect();
    sizes.disconnect();
    styles.forEach(style=>style.remove());
    delete room.dataset.measured;
  });
}
